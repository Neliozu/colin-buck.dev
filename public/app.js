const STATUS_LABELS = {
  all: "ALLE",
  active: "AKTIV",
  planned: "GEPLANT",
  paused: "PAUSIERT",
  completed: "FERTIG",
};

const state = {
  data: null,
  statusFilter: "all",
  searchQuery: "",
};

const els = {
  siteTitle: document.getElementById("siteTitle"),
  aboutRole: document.getElementById("aboutRole"),
  aboutBio: document.getElementById("aboutBio"),
  statusText: document.getElementById("statusText"),
  emailLink: document.getElementById("emailLink"),
  copyEmailBtn: document.getElementById("copyEmailBtn"),
  aboutLocation: document.getElementById("aboutLocation"),
  socialList: document.getElementById("socialList"),
  footerCopy: document.getElementById("footerCopy"),
  footerUpdated: document.getElementById("footerUpdated"),
  heroSubtitle: document.getElementById("heroSubtitle"),
  telemetryStats: document.getElementById("telemetryStats"),
  statusFilters: document.getElementById("statusFilters"),
  projectSearch: document.getElementById("projectSearch"),
  projectsGrid: document.getElementById("projectsGrid"),
  emptyState: document.getElementById("emptyState"),
  infosGrid: document.getElementById("infosGrid"),
  focusList: document.getElementById("focusList"),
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
    month: "2-digit",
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

function createSegmentedMeter(progress, status, labelText) {
  const block = el("div", "meter-block");
  const meta = el("div", "meter-meta");
  meta.append(el("span", "", labelText || "FORTSCHRITT"), el("span", "", `${progress}%`));

  const segs = el("div", "meter-segments");
  segs.setAttribute("role", "progressbar");
  segs.setAttribute("aria-valuenow", String(progress));
  segs.setAttribute("aria-valuemin", "0");
  segs.setAttribute("aria-valuemax", "100");

  const filledCount = Math.round(Math.max(0, Math.min(100, progress)) / 10);
  const fillClass =
    status === "active"
      ? "meter-seg--active"
      : status === "completed"
        ? "meter-seg--completed"
        : "meter-seg--filled";

  for (let i = 0; i < 10; i++) {
    segs.append(el("span", `meter-seg ${i < filledCount ? fillClass : ""}`));
  }

  block.append(meta, segs);
  return block;
}

/* ==========================================================================
   Renderers
   ========================================================================== */
function renderRailAndHeader(data) {
  const { profile, site, projects } = data;
  document.title = `${profile.name.toUpperCase()} // PROJEKTE`;
  els.siteTitle.textContent = profile.name;
  els.aboutRole.textContent = profile.role;
  els.aboutBio.textContent = profile.bio;
  els.statusText.textContent = profile.statusText;
  els.heroSubtitle.textContent = site.subtitle;

  els.emailLink.textContent = profile.email;
  els.emailLink.href = `mailto:${profile.email}`;
  els.aboutLocation.textContent = profile.location ? `STANDORT: ${profile.location.toUpperCase()}` : "";

  els.copyEmailBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      showToast("E-MAIL KOPIERT");
    } catch {
      showToast("KOPIEREN FEHLGESCHLAGEN");
    }
  });

  els.socialList.replaceChildren(
    ...(profile.socialLinks ?? []).map((item) => {
      const li = document.createElement("li");
      const a = el("a", "rail-social-link");
      a.href = item.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.append(
        el("span", "", item.label),
        el("span", "rail-social-handle", `${item.handle || ""} ↗`)
      );
      li.append(a);
      return li;
    })
  );

  const year = new Date().getFullYear();
  els.footerCopy.textContent = `© ${year} ${profile.name.toUpperCase()}`;
  els.footerUpdated.textContent = site.lastUpdated ? `STAND ${formatDate(site.lastUpdated)}` : "";

  const active = projects.filter((p) => p.status === "active").length;
  const planned = projects.filter((p) => p.status === "planned").length;
  const completed = projects.filter((p) => p.status === "completed").length;

  const stats = [
    { label: "AKTIV", value: String(active).padStart(2, "0"), signal: true },
    { label: "GEPLANT", value: String(planned).padStart(2, "0"), signal: false },
    { label: "FERTIG", value: String(completed).padStart(2, "0"), signal: false },
  ];

  els.telemetryStats.replaceChildren(
    ...stats.map((s) => {
      const cell = el("div", "stat-cell");
      cell.append(
        el("span", "micro-label", s.label),
        el("span", `stat-num ${s.signal ? "stat-num--signal" : ""}`, s.value)
      );
      return cell;
    })
  );

  els.focusList.replaceChildren(
    ...(profile.focusAreas ?? []).map((area, idx) =>
      el("li", "focus-cell", `${String(idx + 1).padStart(2, "0")} / ${area}`)
    )
  );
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
      const btn = el("button", "filter-key", `${STATUS_LABELS[key]} [${counts[key]}]`);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(state.statusFilter === key));
      btn.addEventListener("click", () => {
        state.statusFilter = key;
        renderStatusFilters(state.data.projects);
        renderProjects();
      });
      return btn;
    })
  );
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
      const card = el("article", "spec-card");

      const head = el("div", "spec-head");
      head.append(
        el("span", "spec-code", `PRJ-${String(idx + 1).padStart(2, "0")} // ${(project.category || "").toUpperCase()}`)
      );

      const led = el("span", `led-status led-status--${project.status}`);
      led.append(el("span", "led-dot"), document.createTextNode(STATUS_LABELS[project.status] ?? project.status));
      head.append(led);

      const title = el("h3", "spec-title", project.title);
      const summary = el("p", "spec-summary", project.summary);
      const meter = createSegmentedMeter(
        project.progress ?? 0,
        project.status,
        `UPDATE ${formatDate(project.updatedAt)}`
      );

      const foot = el("div", "spec-foot");
      foot.append(el("span", "spec-tags", (project.tags ?? []).join(" / ")));

      const openBtn = el("button", "key-btn", "DETAILS ↗");
      openBtn.type = "button";
      openBtn.addEventListener("click", () => openProjectDialog(project, idx + 1));
      foot.append(openBtn);

      card.append(head, title, summary, meter, foot);
      return card;
    })
  );
}

function openProjectDialog(project, num) {
  const led = el("span", `led-status led-status--${project.status}`);
  led.append(el("span", "led-dot"), document.createTextNode(STATUS_LABELS[project.status] ?? project.status));

  els.dialogMeta.replaceChildren(
    el("span", "", `PRJ-${String(num).padStart(2, "0")}`),
    led,
    el("span", "", `STAND ${formatDate(project.updatedAt)}`)
  );

  els.dialogTitle.textContent = project.title;
  els.dialogDescription.textContent = project.description || project.summary;
  els.dialogProgressWrap.replaceChildren(
    createSegmentedMeter(project.progress ?? 0, project.status, "FORTSCHRITT")
  );
  els.dialogTags.textContent = project.tags?.length ? `TAGS: ${project.tags.join(" / ")}` : "";

  const milestones = project.milestones ?? [];
  els.dialogMilestones.replaceChildren(
    ...(milestones.length
      ? milestones.map((m) => {
          const li = el("li", `milestone-item ${m.done ? "milestone-item--done" : ""}`);
          li.append(el("span", "milestone-check", m.done ? "[X]" : "[ ]"), el("span", "", m.title));
          return li;
        })
      : [el("li", "milestone-item", "Keine Meilensteine eingetragen.")])
  );

  const updates = project.updates ?? [];
  els.dialogUpdates.replaceChildren(
    ...(updates.length
      ? updates.map((u) => {
          const li = el("li", "update-item");
          li.append(el("span", "update-date", formatDate(u.date)), el("span", "", u.text));
          return li;
        })
      : [el("li", "update-item", "Keine Logbuch-Einträge.")])
  );

  const links = [];
  if (project.links?.demo) {
    const a = el("a", "signal-link", "LIVE-DEMO ↗");
    a.href = project.links.demo;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    links.push(a);
  }
  if (project.links?.repo) {
    const a = el("a", "signal-link", "REPOSITORY ↗");
    a.href = project.links.repo;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    links.push(a);
  }
  if (project.links?.docs) {
    const a = el("a", "signal-link", "DOKUMENTATION ↗");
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
    ...infos.map((info, idx) => {
      const card = el("article", "notice-card");
      const top = el("div", "notice-top");
      top.append(
        el("span", "", `${String(idx + 1).padStart(2, "0")} // ${info.badge || "INFO"}`),
        el("span", "", formatDate(info.updatedAt))
      );

      card.append(top, el("h3", "notice-title", info.title), el("p", "notice-desc", info.description));

      if (info.url) {
        const link = el("a", "signal-link", `${(info.linkLabel || "ÖFFNEN").toUpperCase()} ↗`);
        link.href = info.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        card.append(link);
      }

      return card;
    })
  );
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

    renderRailAndHeader(data);
    renderStatusFilters(data.projects);
    renderProjects();
    renderInfos(data.importantInfos ?? []);

    els.projectSearch.addEventListener("input", (event) => {
      state.searchQuery = event.target.value;
      renderProjects();
    });
  } catch (error) {
    console.error("Fehler beim Laden der Projektdaten:", error);
    els.projectsGrid.replaceChildren(
      el("p", "empty-state", "DATEN KONNTEN NICHT GELADEN WERDEN.")
    );
  }
}

init();
