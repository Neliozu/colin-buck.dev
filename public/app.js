const STATUS_LABELS = {
  all: "Alle",
  active: "Aktiv",
  planned: "Geplant",
  paused: "Pausiert",
  completed: "Fertig",
};

const state = {
  data: null,
  statusFilter: "all",
  searchQuery: "",
};

const els = {
  siteTitle: document.getElementById("siteTitle"),
  heroTitle: document.getElementById("heroTitle"),
  heroSubtitle: document.getElementById("heroSubtitle"),
  introMeta: document.getElementById("introMeta"),
  statusFilters: document.getElementById("statusFilters"),
  projectSearch: document.getElementById("projectSearch"),
  projectsGrid: document.getElementById("projectsGrid"),
  emptyState: document.getElementById("emptyState"),
  infosGrid: document.getElementById("infosGrid"),
  aboutRole: document.getElementById("aboutRole"),
  aboutBio: document.getElementById("aboutBio"),
  focusList: document.getElementById("focusList"),
  locationRow: document.getElementById("locationRow"),
  aboutLocation: document.getElementById("aboutLocation"),
  emailLink: document.getElementById("emailLink"),
  copyEmailBtn: document.getElementById("copyEmailBtn"),
  socialList: document.getElementById("socialList"),
  footerCopy: document.getElementById("footerCopy"),
  footerUpdated: document.getElementById("footerUpdated"),
  themeToggle: document.getElementById("themeToggle"),
  dialog: document.getElementById("projectDialog"),
  dialogCloseBtn: document.getElementById("dialogCloseBtn"),
  dialogMeta: document.getElementById("dialogMeta"),
  dialogTitle: document.getElementById("dialogTitle"),
  dialogDescription: document.getElementById("dialogDescription"),
  dialogProgressWrap: document.getElementById("dialogProgressWrap"),
  dialogTags: document.getElementById("dialogTags"),
  dialogMilestones: document.getElementById("dialogMilestones"),
  dialogUpdates: document.getElementById("dialogUpdates"),
  dialogLinks: document.getElementById("dialogLinks"),
  toast: document.getElementById("toast"),
};

/* ==========================================================================
   Theme Toggle (Modern Web Guidance dark-mode-toggle)
   ========================================================================== */
const schemeMeta = document.querySelector('meta[name="color-scheme"]');
const darkMediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

function getSystemScheme() {
  return darkMediaQuery.matches ? "dark" : "light";
}

function getStoredScheme() {
  try {
    const val = localStorage.getItem("color-scheme");
    return val === "light" || val === "dark" ? val : null;
  } catch {
    return null;
  }
}

function applySchemeToMeta(scheme) {
  schemeMeta.content = scheme ?? "light dark";
}

els.themeToggle.addEventListener("click", () => {
  const rendered = getStoredScheme() ?? getSystemScheme();
  const target = rendered === "dark" ? "light" : "dark";
  const system = getSystemScheme();

  if (target === system) {
    try {
      localStorage.removeItem("color-scheme");
    } catch {}
    applySchemeToMeta(null);
  } else {
    try {
      localStorage.setItem("color-scheme", target);
    } catch {}
    applySchemeToMeta(target);
  }
});

window.addEventListener("storage", (event) => {
  if (event.key === "color-scheme") {
    applySchemeToMeta(getStoredScheme());
  }
});

/* ==========================================================================
   Dialog Exit & Light-Dismiss Fallbacks
   ========================================================================== */
let supportsDisplayTransition;
function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
    return false;
  }
  const probe = document.createElement("div");
  probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = "none";
  supportsDisplayTransition = getComputedStyle(probe).display === "block";
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.("overlay", "auto") && canTransitionDisplay());
}

async function closeDialog(dialog) {
  if (!dialog.open) return;
  if (!supportsTopLayerExit()) {
    dialog.setAttribute("data-closing", "");
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 1000)),
      ]);
    }
    if (!dialog.hasAttribute("data-closing")) return;
    dialog.removeAttribute("data-closing");
  }
  dialog.close();
}

els.dialogCloseBtn.addEventListener("click", () => closeDialog(els.dialog));

els.dialog.addEventListener("cancel", (event) => {
  if (!supportsTopLayerExit()) {
    event.preventDefault();
    closeDialog(els.dialog);
  }
});

if (!("closedBy" in HTMLDialogElement.prototype)) {
  els.dialog.addEventListener("click", (event) => {
    if (event.target !== els.dialog) return;
    const rect = els.dialog.getBoundingClientRect();
    const inside =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!inside) closeDialog(els.dialog);
  });
}

/* ==========================================================================
   Helpers
   ========================================================================== */
function formatDate(isoDate) {
  if (!isoDate) return "";
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("de-DE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

let toastTimer;
function showToast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 2200);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/* ==========================================================================
   Renderers
   ========================================================================== */
function renderIntro(data) {
  document.title = `${data.profile.name} — Projekte & Infos`;
  els.siteTitle.textContent = data.site.title;
  els.heroTitle.textContent = `${data.profile.name} — Projekte & Notizen`;
  els.heroSubtitle.textContent = data.site.subtitle;

  const projects = data.projects;
  const active = projects.filter((p) => p.status === "active").length;
  const completed = projects.filter((p) => p.status === "completed").length;
  const planned = projects.filter((p) => p.status === "planned").length;

  const items = [
    { strong: `${active}`, text: " aktiv" },
    { strong: `${planned}`, text: " geplant" },
    { strong: `${completed}`, text: " fertig" },
  ];

  const metaNodes = items.map((item) => {
    const span = el("span", "intro-meta-item");
    span.append(el("strong", "", item.strong), document.createTextNode(item.text));
    return span;
  });

  if (data.profile.statusText) {
    metaNodes.push(el("span", "intro-meta-item", `· ${data.profile.statusText}`));
  }

  els.introMeta.replaceChildren(...metaNodes);
}

function renderStatusFilters(projects) {
  const counts = { all: projects.length, active: 0, planned: 0, paused: 0, completed: 0 };
  for (const p of projects) {
    if (counts[p.status] !== undefined) counts[p.status] += 1;
  }

  const keys = ["all", "active", "planned", "paused", "completed"].filter(
    (k) => k === "all" || counts[k] > 0
  );

  els.statusFilters.replaceChildren(
    ...keys.map((key) => {
      const btn = el("button", "filter-tab");
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(state.statusFilter === key));
      btn.append(
        document.createTextNode(STATUS_LABELS[key]),
        el("span", "filter-count", `(${counts[key]})`)
      );
      btn.addEventListener("click", () => {
        state.statusFilter = key;
        renderStatusFilters(state.data.projects);
        renderProjects();
      });
      return btn;
    })
  );
}

function createProgressInline(progress, status, updatedAt) {
  const wrap = el("div", "progress-inline");
  const meta = el("div", "progress-inline-meta");
  meta.append(
    el("span", "", updatedAt ? formatDate(updatedAt) : "Fortschritt"),
    el("span", "", `${progress}%`)
  );

  const bar = el("div", "progress-bar");
  bar.setAttribute("role", "progressbar");
  bar.setAttribute("aria-valuenow", String(progress));
  bar.setAttribute("aria-valuemin", "0");
  bar.setAttribute("aria-valuemax", "100");

  const fill = el("div", `progress-bar-fill progress-bar-fill--${status}`);
  fill.style.width = `${Math.max(0, Math.min(100, progress))}%`;

  bar.append(fill);
  wrap.append(meta, bar);
  return wrap;
}

function renderProjects() {
  const query = state.searchQuery.trim().toLowerCase();
  const filtered = state.data.projects.filter((p) => {
    const matchesStatus = state.statusFilter === "all" || p.status === state.statusFilter;
    if (!matchesStatus) return false;
    if (!query) return true;
    const haystack = [p.title, p.summary, p.category, ...(p.tags ?? [])].join(" ").toLowerCase();
    return haystack.includes(query);
  });

  els.emptyState.hidden = filtered.length > 0;

  els.projectsGrid.replaceChildren(
    ...filtered.map((project, idx) => {
      const row = el("article", "project-row");
      const num = el("div", "project-index", String(idx + 1).padStart(2, "0"));

      const body = el("div", "project-body");
      const headingLine = el("div", "project-heading-line");
      const titleBtn = el("button", "project-title-btn", project.title);
      titleBtn.type = "button";
      titleBtn.addEventListener("click", () => openProjectDialog(project));

      headingLine.append(titleBtn, el("span", "project-category", project.category ?? ""));
      body.append(headingLine, el("p", "project-summary", project.summary));

      if (project.tags?.length) {
        body.append(el("p", "project-tags", project.tags.join(" · ")));
      }

      const aside = el("div", "project-aside");
      aside.append(
        el(
          "span",
          `status-label status-label--${project.status}`,
          STATUS_LABELS[project.status] ?? project.status
        ),
        createProgressInline(project.progress ?? 0, project.status, project.updatedAt)
      );

      const detailBtn = el("button", "row-detail-btn", "Details →");
      detailBtn.type = "button";
      detailBtn.addEventListener("click", () => openProjectDialog(project));
      aside.append(detailBtn);

      row.append(num, body, aside);
      return row;
    })
  );
}

function openProjectDialog(project) {
  els.dialogMeta.replaceChildren(
    el(
      "span",
      `status-label status-label--${project.status}`,
      STATUS_LABELS[project.status] ?? project.status
    ),
    el("span", "", project.category ?? ""),
    el("span", "", `Stand ${formatDate(project.updatedAt)}`)
  );

  els.dialogTitle.textContent = project.title;
  els.dialogDescription.textContent = project.description || project.summary;
  els.dialogProgressWrap.replaceChildren(
    createProgressInline(project.progress ?? 0, project.status, "")
  );
  els.dialogTags.textContent = project.tags?.length ? `Themen: ${project.tags.join(" · ")}` : "";

  const milestones = project.milestones ?? [];
  els.dialogMilestones.replaceChildren(
    ...(milestones.length
      ? milestones.map((m) => {
          const li = el("li", `milestone-item ${m.done ? "milestone-item--done" : ""}`);
          li.append(el("span", "milestone-check", m.done ? "[x]" : "[ ]"), el("span", "", m.title));
          return li;
        })
      : [el("li", "milestone-item", "Noch keine Meilensteine eingetragen.")])
  );

  const updates = project.updates ?? [];
  els.dialogUpdates.replaceChildren(
    ...(updates.length
      ? updates.map((u) => {
          const li = el("li", "update-item");
          li.append(el("span", "update-date", formatDate(u.date)), el("span", "", u.text));
          return li;
        })
      : [el("li", "update-item", "Noch keine Einträge.")])
  );

  const links = [];
  if (project.links?.demo) {
    const a = el("a", "text-link", "Live-Demo ↗");
    a.href = project.links.demo;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    links.push(a);
  }
  if (project.links?.repo) {
    const a = el("a", "text-link", "Repository ↗");
    a.href = project.links.repo;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    links.push(a);
  }
  if (project.links?.docs) {
    const a = el("a", "text-link", "Dokumentation ↗");
    a.href = project.links.docs;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    links.push(a);
  }

  els.dialogLinks.hidden = links.length === 0;
  els.dialogLinks.replaceChildren(...links);
  els.dialog.showModal();
}

function renderInfos(infos) {
  els.infosGrid.replaceChildren(
    ...infos.map((info) => {
      const item = el("article", "info-item");
      const meta = el("div", "info-meta");
      meta.append(el("span", "", info.badge || "Info"), el("span", "", formatDate(info.updatedAt)));

      item.append(meta, el("h3", "info-title", info.title), el("p", "info-desc", info.description));

      if (info.url) {
        const link = el("a", "text-link", `${info.linkLabel || "Öffnen"} ↗`);
        link.href = info.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        item.append(link);
      }

      return item;
    })
  );
}

function renderAbout(profile, site) {
  els.aboutRole.textContent = profile.role;
  els.aboutBio.textContent = profile.bio;
  els.focusList.textContent = (profile.focusAreas ?? []).join(" · ");

  if (profile.location) {
    els.aboutLocation.textContent = profile.location;
    els.locationRow.hidden = false;
  } else {
    els.locationRow.hidden = true;
  }

  els.emailLink.textContent = profile.email;
  els.emailLink.href = `mailto:${profile.email}`;

  els.copyEmailBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      showToast("E-Mail kopiert");
    } catch {
      showToast("Kopieren nicht möglich");
    }
  });

  els.socialList.replaceChildren(
    ...(profile.socialLinks ?? []).map((item) => {
      const li = document.createElement("li");
      const a = el("a", "social-link");
      a.href = item.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.append(
        el("span", "social-label", item.label),
        el("span", "social-handle", `${item.handle || ""} ↗`)
      );
      li.append(a);
      return li;
    })
  );

  const year = new Date().getFullYear();
  els.footerCopy.textContent = `© ${year} ${profile.name}`;
  els.footerUpdated.textContent = site.lastUpdated
    ? `Stand: ${formatDate(site.lastUpdated)}`
    : "";
}

/* ==========================================================================
   Init
   ========================================================================== */
async function init() {
  try {
    const response = await fetch("./data/site-data.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    state.data = data;

    renderIntro(data);
    renderStatusFilters(data.projects);
    renderProjects();
    renderInfos(data.importantInfos ?? []);
    renderAbout(data.profile, data.site);

    els.projectSearch.addEventListener("input", (event) => {
      state.searchQuery = event.target.value;
      renderProjects();
    });
  } catch (error) {
    console.error("Fehler beim Laden der Projektdaten:", error);
    els.projectsGrid.replaceChildren(
      el("p", "empty-state", "Projektdaten konnten nicht geladen werden.")
    );
  }
}

init();
