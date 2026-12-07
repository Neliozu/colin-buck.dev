const STATUS_LABELS = {
  all: "Alle",
  active: "Aktiv",
  planned: "Geplant",
  paused: "Pausiert",
  completed: "Fertig",
};

const state = {
  data: null,
  activeTab: "all",
  statusFilter: "all",
  searchQuery: "",
};

const els = {
  siteStamp: document.getElementById("siteStamp"),
  footerUpdated: document.getElementById("footerUpdated"),
  folderTabs: document.getElementById("folderTabs"),
  tabProjectsCount: document.getElementById("tabProjectsCount"),
  tabInfosCount: document.getElementById("tabInfosCount"),
  heroTitle: document.getElementById("heroTitle"),
  heroSubtitle: document.getElementById("heroSubtitle"),
  heroCounters: document.getElementById("heroCounters"),
  statusText: document.getElementById("statusText"),
  statusFilters: document.getElementById("statusFilters"),
  projectSearch: document.getElementById("projectSearch"),
  projectsGrid: document.getElementById("projectsGrid"),
  emptyState: document.getElementById("emptyState"),
  infosGrid: document.getElementById("infosGrid"),
  aboutRole: document.getElementById("aboutRole"),
  aboutBio: document.getElementById("aboutBio"),
  focusList: document.getElementById("focusList"),
  emailLink: document.getElementById("emailLink"),
  copyEmailBtn: document.getElementById("copyEmailBtn"),
  aboutLocation: document.getElementById("aboutLocation"),
  socialList: document.getElementById("socialList"),
  footerCopy: document.getElementById("footerCopy"),
  themeToggle: document.getElementById("themeToggle"),
  dialog: document.getElementById("projectDialog"),
  dialogSpine: document.getElementById("dialogSpine"),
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
   Folder Tabs Logic
   ========================================================================== */
function setActiveTab(tab) {
  state.activeTab = tab;
  const tabButtons = els.folderTabs.querySelectorAll(".folder-tab");
  for (const btn of tabButtons) {
    btn.setAttribute("aria-pressed", String(btn.dataset.tab === tab));
  }

  const sections = document.querySelectorAll("[data-section]");
  for (const sec of sections) {
    const name = sec.dataset.section;
    if (tab === "all") {
      sec.hidden = false;
    } else if (name === "intro") {
      sec.hidden = true;
    } else {
      sec.hidden = name !== tab;
    }
  }
}

els.folderTabs.addEventListener("click", (event) => {
  const btn = event.target.closest(".folder-tab");
  if (!btn) return;
  setActiveTab(btn.dataset.tab);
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

function createChunkyProgress(progress, status) {
  const wrap = el("div", "chunky-progress");
  const meta = el("div", "chunky-progress-meta");
  meta.append(el("span", "", "Fortschritt"), el("span", "", `${progress}%`));

  const track = el("div", "chunky-track");
  track.setAttribute("role", "progressbar");
  track.setAttribute("aria-valuenow", String(progress));
  track.setAttribute("aria-valuemin", "0");
  track.setAttribute("aria-valuemax", "100");

  const fill = el("div", `chunky-fill chunky-fill--${status}`);
  fill.style.width = `${Math.max(0, Math.min(100, progress))}%`;

  track.append(fill);
  wrap.append(meta, track);
  return wrap;
}

/* ==========================================================================
   Renderers
   ========================================================================== */
function renderHeaderAndIntro(data) {
  const { profile, site, projects, importantInfos } = data;
  document.title = `${profile.name} — Projekt-Mappe`;
  els.siteStamp.textContent = `${profile.name.toUpperCase()} · PROJEKT-MAPPE`;
  els.footerUpdated.textContent = site.lastUpdated ? `Stand: ${formatDate(site.lastUpdated)}` : "";
  els.heroTitle.textContent = `${profile.name}s Projekte`;
  els.heroSubtitle.textContent = site.subtitle;
  els.statusText.textContent = profile.statusText;

  els.tabProjectsCount.textContent = String(projects.length);
  els.tabInfosCount.textContent = String((importantInfos ?? []).length);

  const active = projects.filter((p) => p.status === "active").length;
  const completed = projects.filter((p) => p.status === "completed").length;
  const planned = projects.filter((p) => p.status === "planned").length;

  els.heroCounters.replaceChildren(
    el("span", "counter-chip counter-chip--butter", `${active} Aktiv`),
    el("span", "counter-chip counter-chip--sky", `${planned} Geplant`),
    el("span", "counter-chip counter-chip--mint", `${completed} Fertig`)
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
      const btn = el("button", "switch-pill", `${STATUS_LABELS[key]} (${counts[key]})`);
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
      const card = el("article", "project-card");

      const spine = el("div", `card-spine card-spine--${project.status}`);
      spine.append(
        el("span", "", `#${String(idx + 1).padStart(2, "0")} · ${STATUS_LABELS[project.status] ?? project.status}`),
        el("span", "", project.category ?? "")
      );

      const body = el("div", "card-body");
      body.append(
        el("h3", "card-title", project.title),
        el("p", "card-summary", project.summary),
        createChunkyProgress(project.progress ?? 0, project.status)
      );

      const tags = el("ul", "sticker-list");
      for (const t of project.tags ?? []) {
        tags.append(el("li", "sticker", t));
      }
      body.append(tags);

      const milestones = project.milestones ?? [];
      const doneCount = milestones.filter((m) => m.done).length;
      const foot = el("div", "card-foot");
      foot.append(
        el(
          "span",
          "card-stat-mini",
          milestones.length ? `${doneCount}/${milestones.length} Meilensteine` : formatDate(project.updatedAt)
        )
      );

      const openBtn = el("button", "craft-btn craft-btn--sm", "Ansehen →");
      openBtn.type = "button";
      openBtn.addEventListener("click", () => openProjectDialog(project));
      foot.append(openBtn);

      body.append(foot);
      card.append(spine, body);
      return card;
    })
  );
}

function openProjectDialog(project) {
  els.dialogSpine.className = `dialog-spine dialog-spine--${project.status}`;
  els.dialogMeta.replaceChildren(
    el("span", "", STATUS_LABELS[project.status] ?? project.status),
    el("span", "", `· ${project.category ?? ""}`),
    el("span", "", `· Update ${formatDate(project.updatedAt)}`)
  );

  els.dialogTitle.textContent = project.title;
  els.dialogDescription.textContent = project.description || project.summary;
  els.dialogProgressWrap.replaceChildren(createChunkyProgress(project.progress ?? 0, project.status));

  els.dialogTags.replaceChildren(...(project.tags ?? []).map((t) => el("li", "sticker", t)));

  const milestones = project.milestones ?? [];
  els.dialogMilestones.replaceChildren(
    ...(milestones.length
      ? milestones.map((m) => {
          const li = el("li", `milestone-item ${m.done ? "milestone-item--done" : ""}`);
          li.append(el("span", "milestone-check", m.done ? "✓" : "○"), el("span", "", m.title));
          return li;
        })
      : [el("li", "milestone-item", "Noch keine Meilensteine.")])
  );

  const updates = project.updates ?? [];
  els.dialogUpdates.replaceChildren(
    ...(updates.length
      ? updates.map((u) => {
          const li = el("li", "update-item");
          li.append(el("span", "update-date", formatDate(u.date)), el("span", "", u.text));
          return li;
        })
      : [el("li", "update-item", "Noch keine Notizen.")])
  );

  const links = [];
  if (project.links?.demo) {
    const a = el("a", "craft-btn craft-btn--sm craft-btn--butter", "Live-Demo ↗");
    a.href = project.links.demo;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    links.push(a);
  }
  if (project.links?.repo) {
    const a = el("a", "craft-btn craft-btn--sm craft-btn--sky", "Repository ↗");
    a.href = project.links.repo;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    links.push(a);
  }
  if (project.links?.docs) {
    const a = el("a", "craft-btn craft-btn--sm", "Doku ↗");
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
      const card = el("article", `note-card note-card--${idx % 4}`);
      const top = el("div", "note-top");
      top.append(el("span", "", info.badge || "Info"), el("span", "", formatDate(info.updatedAt)));

      card.append(top, el("h3", "note-title", info.title), el("p", "note-desc", info.description));

      if (info.url) {
        const a = el("a", "craft-btn craft-btn--sm note-link", `${info.linkLabel || "Öffnen"} ↗`);
        a.href = info.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        card.append(a);
      }

      return card;
    })
  );
}

function renderAbout(profile) {
  els.aboutRole.textContent = profile.role;
  els.aboutBio.textContent = profile.bio;
  els.focusList.replaceChildren(...(profile.focusAreas ?? []).map((item) => el("li", "sticker", item)));

  els.emailLink.textContent = profile.email;
  els.emailLink.href = `mailto:${profile.email}`;
  els.aboutLocation.textContent = profile.location ? `Standort: ${profile.location}` : "";

  els.copyEmailBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      showToast("E-Mail kopiert ✓");
    } catch {
      showToast("Kopieren nicht möglich");
    }
  });

  els.socialList.replaceChildren(
    ...(profile.socialLinks ?? []).map((item) => {
      const li = document.createElement("li");
      const a = el("a", "craft-btn craft-btn--sm", `${item.label} ↗`);
      a.href = item.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      li.append(a);
      return li;
    })
  );

  els.footerCopy.textContent = `© ${new Date().getFullYear()} ${profile.name}`;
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

    renderHeaderAndIntro(data);
    renderStatusFilters(data.projects);
    renderProjects();
    renderInfos(data.importantInfos ?? []);
    renderAbout(data.profile);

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
