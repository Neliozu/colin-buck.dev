const UI = {
  de: {
    locale: "de-DE",
    pageTitleSuffix: "Projekte & Profil",
    skipLink: "Direkt zum Inhalt",
    navProjects: "Projekte",
    navInfos: "Infos",
    navContact: "Kontakt",
    themeToDark: "Dunkel",
    themeToLight: "Hell",
    langBtn: "EN",
    langAria: "Switch to English",
    themeAria: "Farbschema umschalten",
    currentlyLabel: "Aktuell",
    mainFocusLabel: "Hauptfokus",
    locationLabel: "Standort",
    focusLabel: "Schwerpunkte",
    projectsHeading: "Projekte",
    infosHeading: "Wichtige Infos & Links",
    footerTagline: "Projekte & Infos — direkt einsehbar",
    emailTitle: "Klicken zum Kopieren",
    emailAriaPrefix: "E-Mail-Adresse kopieren:",
    copiedToast: "E-Mail kopiert",
    copyFailedToast: "Kopieren nicht möglich",
    liveDemo: "Live-Demo ↗",
    openLiveDemo: "Live-Demo öffnen ↗",
    liveSite: "Website ↗",
    openLiveSite: "Website öffnen ↗",
    code: "Code ↗",
    repo: "Repository / Code ↗",
    docs: "Dokumentation ↗",
    cv: "Lebenslauf (PDF) ↗",
    details: "Details →",
    close: "Schließen",
    highlightsTitle: "Details & Highlights",
    milestones: "Meilensteine",
    updates: "Fortschritts-Log",
    standPrefix: "Stand",
    updatePrefix: "Update",
    openDefault: "Öffnen",
    privacyBtn: "Datenschutz",
    privacyTitle: "Datenschutzerklärung",
    privacySections: [
      {
        heading: "1. Verantwortlicher",
        text: "Colin Buck, Saarbrücken · E-Mail: colin.buck@web.de",
      },
      {
        heading: "2. Hosting & Server-Logs",
        text: "Diese Website wird über Cloudflare Workers bereitgestellt. Beim Aufruf werden technisch erforderliche Verbindungsdaten (z. B. IP-Adresse, Zeitpunkt, aufgerufene URL) kurzzeitig zur Auslieferung und Absicherung durch Cloudflare verarbeitet.",
      },
      {
        heading: "3. Lokale Schriften, Cookies & Tracking",
        text: "Alle Schriftarten werden lokal vom eigenen Server geladen — es findet keine Verbindung zu Google Fonts statt. Diese Website setzt keine Cookies, kein Analytics und kein Tracking ein. Lediglich das gewählte Farbschema (Hell/Dunkel) und die Sprache (DE/EN) werden lokal im Browser (localStorage) gespeichert.",
      },
      {
        heading: "4. Externe Links",
        text: "Bei Klick auf externe Links (z. B. GitHub, LinkedIn oder verlinkte Live-Demos) gelten die Datenschutzbestimmungen der jeweiligen Zielseiten.",
      },
    ],
    status: {
      all: "Alle",
      active: "Aktiv",
      planned: "Geplant",
      paused: "Pausiert",
      completed: "Fertig",
    },
  },
  en: {
    locale: "en-US",
    pageTitleSuffix: "Projects & Profile",
    skipLink: "Skip to content",
    navProjects: "Projects",
    navInfos: "Info",
    navContact: "Contact",
    themeToDark: "Dark",
    themeToLight: "Light",
    langBtn: "DE",
    langAria: "Auf Deutsch wechseln",
    themeAria: "Toggle color scheme",
    currentlyLabel: "Current",
    mainFocusLabel: "Main Focus",
    locationLabel: "Location",
    focusLabel: "Focus Areas",
    projectsHeading: "Projects",
    infosHeading: "Key Info & Links",
    footerTagline: "Projects & info — directly accessible",
    emailTitle: "Click to copy",
    emailAriaPrefix: "Copy email address:",
    copiedToast: "Email copied",
    copyFailedToast: "Could not copy",
    liveDemo: "Live Demo ↗",
    openLiveDemo: "Open Live Demo ↗",
    liveSite: "Website ↗",
    openLiveSite: "Open Website ↗",
    code: "Code ↗",
    repo: "Repository / Code ↗",
    docs: "Documentation ↗",
    cv: "Resume (PDF) ↗",
    details: "Details →",
    close: "Close",
    highlightsTitle: "Details & Highlights",
    milestones: "Milestones",
    updates: "Progress Log",
    standPrefix: "Updated",
    updatePrefix: "Updated",
    openDefault: "Open",
    privacyBtn: "Privacy",
    privacyTitle: "Privacy Policy",
    privacySections: [
      {
        heading: "1. Controller",
        text: "Colin Buck, Saarbrücken, Germany · Email: colin.buck@web.de",
      },
      {
        heading: "2. Hosting & Server Logs",
        text: "This website is served via Cloudflare Workers. When visiting the site, technically necessary connection data (such as IP address, timestamp, and requested URL) is briefly processed by Cloudflare to deliver and secure the service.",
      },
      {
        heading: "3. Local Fonts, Cookies & Tracking",
        text: "All fonts are self-hosted directly on this server — no requests are made to Google Fonts. This site uses no cookies, no analytics, and no tracking. Only your chosen color scheme (Light/Dark) and language (DE/EN) are saved locally in your browser (localStorage).",
      },
      {
        heading: "4. External Links",
        text: "When clicking external links (such as GitHub, LinkedIn, or linked live demos), the privacy policies of those respective websites apply.",
      },
    ],
    status: {
      all: "All",
      active: "Active",
      planned: "Planned",
      paused: "Paused",
      completed: "Completed",
    },
  },
};

const STATUS_ORDER = {
  active: 0,
  planned: 1,
  paused: 2,
  completed: 3,
};

const getSavedLang = () => {
  try {
    const v = localStorage.getItem("site-lang");
    return v === "en" || v === "de" ? v : "de";
  } catch {
    return "de";
  }
};

const state = {
  lang: getSavedLang(),
  cache: {},
  data: null,
  filter: "all",
};

const $ = (id) => document.getElementById(id);
const t = () => UI[state.lang];

/* Theme toggle (Modern Web Guidance dark-mode-toggle) */
const schemeMeta = document.querySelector('meta[name="color-scheme"]');
const darkMQ = window.matchMedia("(prefers-color-scheme: dark)");
const getStoredScheme = () => {
  try {
    const v = localStorage.getItem("color-scheme");
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
};

$("themeToggle").addEventListener("click", () => {
  const sys = darkMQ.matches ? "dark" : "light";
  const target = (getStoredScheme() ?? sys) === "dark" ? "light" : "dark";
  if (target === sys) {
    try { localStorage.removeItem("color-scheme"); } catch {}
    schemeMeta.content = "light dark";
  } else {
    try { localStorage.setItem("color-scheme", target); } catch {}
    schemeMeta.content = target;
  }
});
window.addEventListener("storage", (e) => {
  if (e.key === "color-scheme") schemeMeta.content = getStoredScheme() ?? "light dark";
  if (e.key === "site-lang") {
    const next = getSavedLang();
    if (next !== state.lang) switchLanguage(next);
  }
});

/* Dialog light-dismiss fallback */
function bindDialogClose(dlg, closeBtn) {
  closeBtn.addEventListener("click", () => dlg.close());
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    dlg.addEventListener("click", (e) => {
      if (e.target !== dlg) return;
      const r = dlg.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) {
        dlg.close();
      }
    });
  }
}

const dialog = $("projectDialog");
const privacyDialog = $("privacyDialog");
bindDialogClose(dialog, $("dialogCloseBtn"));
bindDialogClose(privacyDialog, $("privacyCloseBtn"));

const el = (tag, cls, txt) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (txt !== undefined) n.textContent = txt;
  return n;
};

const fmtDate = (iso) => {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : new Intl.DateTimeFormat(t().locale, { day: "2-digit", month: "short", year: "numeric" }).format(d);
};

let toastTimer;
function toast(msg) {
  const node = $("toast");
  node.textContent = msg;
  node.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { node.hidden = true; }, 2000);
}

function makeProgress(pct, status) {
  const row = el("div", "progress-row");
  const track = el("div", "progress-track");
  track.setAttribute("role", "progressbar");
  track.setAttribute("aria-valuenow", String(pct));
  track.setAttribute("aria-valuemin", "0");
  track.setAttribute("aria-valuemax", "100");
  const fill = el("div", `progress-fill progress-fill--${status}`);
  fill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  track.append(fill);
  row.append(track, el("span", "mono-meta", `${pct}%`));
  return row;
}

function applyStaticLabels() {
  const ui = t();
  document.documentElement.lang = state.lang;
  $("skipLink").textContent = ui.skipLink;
  $("navProjects").textContent = ui.navProjects;
  $("navInfos").textContent = ui.navInfos;
  $("navContact").textContent = ui.navContact;
  $("themeToDark").textContent = ui.themeToDark;
  $("themeToLight").textContent = ui.themeToLight;
  $("themeToggle").setAttribute("aria-label", ui.themeAria);
  $("langToggle").textContent = ui.langBtn;
  $("langToggle").setAttribute("aria-label", ui.langAria);
  $("currentlyLabel").textContent = ui.currentlyLabel;
  $("mainFocusLabel").textContent = ui.mainFocusLabel;
  $("locationLabel").textContent = ui.locationLabel;
  $("focusLabel").textContent = ui.focusLabel;
  $("projectsHeading").textContent = ui.projectsHeading;
  $("infosHeading").textContent = ui.infosHeading;
  $("footerTagline").textContent = ui.footerTagline;
  $("privacyBtn").textContent = ui.privacyBtn;
  $("privacyEyebrow").textContent = ui.privacyBtn;
  $("privacyTitle").textContent = ui.privacyTitle;
  $("privacyCloseBtn").textContent = ui.close;
  $("dialogCloseBtn").textContent = ui.close;
  $("highlightsTitle").textContent = ui.highlightsTitle;
  $("milestonesTitle").textContent = ui.milestones;
  $("updatesTitle").textContent = ui.updates;
}

function renderFilters() {
  const ui = t();
  const projects = state.data.projects;
  const counts = { all: projects.length, active: 0, planned: 0, paused: 0, completed: 0 };
  for (const p of projects) if (counts[p.status] !== undefined) counts[p.status]++;
  const keys = ["all", "active", "planned", "paused", "completed"].filter(
    (k) => k === "all" || counts[k] > 0
  );

  $("statusFilters").replaceChildren(
    ...keys.map((k) => {
      const btn = el("button", "filter-tab", `${ui.status[k]} (${counts[k]})`);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(state.filter === k));
      btn.addEventListener("click", () => {
        state.filter = k;
        renderFilters();
        renderProjects();
      });
      return btn;
    })
  );
}

function renderProjects() {
  const ui = t();
  const list = state.data.projects
    .filter((p) => state.filter === "all" || p.status === state.filter)
    .sort((a, b) => (STATUS_ORDER[a.status] ?? 99) - (STATUS_ORDER[b.status] ?? 99));

  $("projectsGrid").replaceChildren(
    ...list.map((p, idx) => {
      const card = el("article", "project-card");

      const top = el("div", "card-top");
      top.append(
        el("span", "card-index", `${String(idx + 1).padStart(2, "0")} · ${(p.category || ui.projectsHeading).toUpperCase()}`),
        el("span", `status-tag status--${p.status}`, ui.status[p.status] ?? p.status)
      );

      const titleBtn = el("button", "card-title-btn", p.title);
      titleBtn.type = "button";
      titleBtn.addEventListener("click", () => openDialog(p, idx + 1));

      let thumbBtn = null;
      if (p.images?.length) {
        thumbBtn = el("button", "card-thumb-btn");
        thumbBtn.type = "button";
        thumbBtn.setAttribute("aria-label", `${p.title} – ${ui.details}`);
        const img = el("img", "card-thumb");
        img.src = p.images[0].src;
        img.alt = p.images[0].alt || p.title;
        img.loading = "lazy";
        thumbBtn.append(img);
        thumbBtn.addEventListener("click", () => openDialog(p, idx + 1));
      }

      const summary = el("p", "card-summary", p.summary);

      const stack = el("ul", "stack-list");
      for (const tag of p.tags ?? []) stack.append(el("li", "stack-chip", tag));

      const actions = el("div", "card-actions");
      const ext = el("div", "card-ext-links");
      if (p.links?.live) {
        const a = el("a", "text-link", ui.liveSite);
        a.href = p.links.live; a.target = "_blank"; a.rel = "noopener noreferrer";
        ext.append(a);
      } else if (p.links?.demo) {
        const a = el("a", "text-link", ui.liveDemo);
        a.href = p.links.demo; a.target = "_blank"; a.rel = "noopener noreferrer";
        ext.append(a);
      }
      if (p.links?.repo) {
        const a = el("a", "text-link", ui.code);
        a.href = p.links.repo; a.target = "_blank"; a.rel = "noopener noreferrer";
        ext.append(a);
      }
      if (!ext.children.length) {
        ext.append(el("span", "mono-meta", `${ui.standPrefix} ${fmtDate(p.updatedAt)}`));
      }

      const detailBtn = el("button", "detail-link-btn", ui.details);
      detailBtn.type = "button";
      detailBtn.addEventListener("click", () => openDialog(p, idx + 1));

      actions.append(ext, detailBtn);

      const nodes = [top];
      if (thumbBtn) nodes.push(thumbBtn);
      nodes.push(titleBtn, summary, stack, actions);
      card.append(...nodes);
      return card;
    })
  );
}

function openDialog(p, num) {
  const ui = t();
  $("dialogMeta").replaceChildren(
    el("span", "", `${String(num).padStart(2, "0")} · ${(p.category || "").toUpperCase()}`),
    el("span", `status-tag status--${p.status}`, ui.status[p.status] ?? p.status),
    el("span", "", `${ui.updatePrefix} ${fmtDate(p.updatedAt)}`)
  );
  $("dialogTitle").textContent = p.title;
  $("dialogDescription").textContent = p.description || p.summary;

  const gallery = $("dialogGallery");
  if (p.images?.length) {
    gallery.hidden = false;
    let activeIdx = 0;

    const stage = el("div", "gallery-stage");
    const mainImg = el("img", "gallery-main-img");
    const caption = el("p", "gallery-caption");
    stage.append(mainImg, caption);

    const thumbs = el("div", "gallery-thumbs");

    const updateGallery = () => {
      const current = p.images[activeIdx];
      mainImg.src = current.src;
      mainImg.alt = current.alt || p.title;
      caption.textContent = current.caption || "";
      caption.hidden = !current.caption;
      thumbs.querySelectorAll(".gallery-thumb-btn").forEach((b, i) => {
        b.setAttribute("aria-pressed", String(i === activeIdx));
      });
    };

    if (p.images.length > 1) {
      p.images.forEach((im, i) => {
        const b = el("button", "gallery-thumb-btn");
        b.type = "button";
        b.setAttribute("aria-pressed", String(i === 0));
        b.setAttribute("aria-label", im.caption || `Screenshot ${i + 1}`);
        const ti = el("img", "gallery-thumb-img");
        ti.src = im.src;
        ti.alt = im.alt || p.title;
        b.append(ti);
        b.addEventListener("click", () => {
          activeIdx = i;
          updateGallery();
        });
        thumbs.append(b);
      });
      gallery.replaceChildren(stage, thumbs);
    } else {
      gallery.replaceChildren(stage);
    }
    updateGallery();
  } else {
    gallery.hidden = true;
    gallery.replaceChildren();
  }

  const hlWrap = $("dialogHighlightsWrap");
  if (p.highlights?.length) {
    hlWrap.hidden = false;
    $("dialogHighlights").replaceChildren(...p.highlights.map((h) => el("li", "", h)));
  } else {
    hlWrap.hidden = true;
    $("dialogHighlights").replaceChildren();
  }

  $("dialogTags").replaceChildren(...(p.tags ?? []).map((tag) => el("li", "stack-chip", tag)));

  $("dialogMilestones").replaceChildren(
    ...(p.milestones ?? []).map((m) => {
      const li = el("li", `ms-item ${m.done ? "ms-done" : ""}`);
      li.append(el("span", "ms-check", m.done ? "[x]" : "[ ]"), el("span", "", m.title));
      return li;
    })
  );

  $("dialogUpdates").replaceChildren(
    ...(p.updates ?? []).map((u) => {
      const li = document.createElement("li");
      li.append(el("span", "upd-date", fmtDate(u.date)), document.createTextNode(u.text));
      return li;
    })
  );

  const links = [];
  if (p.links?.live) {
    const a = el("a", "action-btn action-btn--primary action-btn--sm", ui.openLiveSite);
    a.href = p.links.live; a.target = "_blank"; a.rel = "noopener noreferrer";
    links.push(a);
  } else if (p.links?.demo) {
    const a = el("a", "action-btn action-btn--primary action-btn--sm", ui.openLiveDemo);
    a.href = p.links.demo; a.target = "_blank"; a.rel = "noopener noreferrer";
    links.push(a);
  }
  if (p.links?.repo) {
    const a = el("a", "action-btn action-btn--sm", ui.repo);
    a.href = p.links.repo; a.target = "_blank"; a.rel = "noopener noreferrer";
    links.push(a);
  }
  if (p.links?.docs) {
    const a = el("a", "action-btn action-btn--sm", ui.docs);
    a.href = p.links.docs; a.target = "_blank"; a.rel = "noopener noreferrer";
    links.push(a);
  }

  $("dialogLinks").hidden = !links.length;
  $("dialogLinks").replaceChildren(...links);
  dialog.showModal();
}

function renderAll() {
  const ui = t();
  const { profile, site, importantInfos } = state.data;

  applyStaticLabels();

  document.title = `${profile.name} — ${ui.pageTitleSuffix}`;
  $("siteTitle").textContent = profile.name;
  $("aboutRole").textContent = profile.role;
  $("heroTitle").textContent = profile.name;
  $("aboutBio").textContent = profile.bio;
  $("statusText").textContent = profile.statusText;
  if (profile.mainFocus) {
    $("mainFocus").textContent = profile.mainFocus;
    $("mainFocusRow").hidden = false;
  } else {
    $("mainFocusRow").hidden = true;
  }
  $("aboutLocation").textContent = profile.location || "";
  $("focusList").textContent = (profile.focusAreas ?? []).join(" · ");

  const emailBtn = $("emailBtn");
  $("emailText").textContent = profile.email;
  emailBtn.title = ui.emailTitle;
  emailBtn.setAttribute("aria-label", `${ui.emailAriaPrefix} ${profile.email}`);

  const socials = (profile.socialLinks ?? []).map((s) => {
    const a = el("a", "action-btn", `${s.label} ↗`);
    a.href = s.url; a.target = "_blank"; a.rel = "noopener noreferrer";
    return a;
  });
  if (profile.cvUrl) {
    const cv = el("a", "action-btn", ui.cv);
    cv.href = profile.cvUrl; cv.target = "_blank"; cv.rel = "noopener noreferrer";
    socials.unshift(cv);
  }
  $("socialList").replaceChildren(...socials);

  renderFilters();
  renderProjects();

  $("infosGrid").replaceChildren(
    ...(importantInfos ?? []).map((info, idx) => {
      const card = el("article", "info-card");
      const top = el("div", "info-top");
      top.append(
        el("span", "", `${String(idx + 1).padStart(2, "0")} · ${info.badge || "Info"}`),
        el("span", "", fmtDate(info.updatedAt))
      );
      card.append(top, el("h3", "info-title", info.title), el("p", "info-desc", info.description));
      if (info.url) {
        const a = el("a", "text-link", `${info.linkLabel || ui.openDefault} ↗`);
        a.href = info.url; a.target = "_blank"; a.rel = "noopener noreferrer";
        a.style.fontSize = "0.86rem";
        card.append(a);
      }
      return card;
    })
  );

  $("footerCopy").textContent = `© ${new Date().getFullYear()} ${profile.name}`;
  $("footerUpdated").textContent = site.lastUpdated ? `${ui.standPrefix}: ${fmtDate(site.lastUpdated)}` : "";
}

async function loadLangData(lang) {
  if (state.cache[lang]) return state.cache[lang];
  const file = lang === "en" ? "./data/site-data.en.json" : "./data/site-data.json";
  const res = await fetch(file, { cache: "no-cache" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  state.cache[lang] = data;
  return data;
}

async function switchLanguage(lang) {
  try {
    const data = await loadLangData(lang);
    state.lang = lang;
    state.data = data;
    try { localStorage.setItem("site-lang", lang); } catch {}
    if (dialog.open) dialog.close();
    renderAll();
  } catch (err) {
    console.error("Language switch error:", err);
  }
}

/* Bind one-time listeners */
let copiedTimer;
$("emailBtn").addEventListener("click", async () => {
  const email = state.data?.profile?.email;
  if (!email) return;
  try {
    await navigator.clipboard.writeText(email);
    $("emailBtn").dataset.copied = "true";
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => { delete $("emailBtn").dataset.copied; }, 1800);
    toast(t().copiedToast);
  } catch {
    toast(t().copyFailedToast);
  }
});

$("langToggle").addEventListener("click", () => {
  switchLanguage(state.lang === "de" ? "en" : "de");
});

$("privacyBtn").addEventListener("click", () => {
  const ui = t();
  $("privacyContent").replaceChildren(
    ...ui.privacySections.map((sec) => {
      const box = el("section", "privacy-section");
      box.append(el("h3", "", sec.heading), el("p", "", sec.text));
      return box;
    })
  );
  privacyDialog.showModal();
});

/* Init */
switchLanguage(state.lang);
