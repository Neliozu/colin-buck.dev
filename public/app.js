const STATUS = {
  all: "Alle",
  active: "Aktiv",
  planned: "Geplant",
  paused: "Pausiert",
  completed: "Fertig",
};

const STATUS_ORDER = {
  active: 0,
  planned: 1,
  paused: 2,
  completed: 3,
};

const state = { data: null, filter: "all" };
const $ = (id) => document.getElementById(id);

/* Theme toggle (Modern Web Guidance dark-mode-toggle) */
const schemeMeta = document.querySelector('meta[name="color-scheme"]');
const darkMQ = window.matchMedia("(prefers-color-scheme: dark)");
const getStored = () => {
  try {
    const v = localStorage.getItem("color-scheme");
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
};

$("themeToggle").addEventListener("click", () => {
  const sys = darkMQ.matches ? "dark" : "light";
  const target = (getStored() ?? sys) === "dark" ? "light" : "dark";
  if (target === sys) {
    try { localStorage.removeItem("color-scheme"); } catch {}
    schemeMeta.content = "light dark";
  } else {
    try { localStorage.setItem("color-scheme", target); } catch {}
    schemeMeta.content = target;
  }
});
window.addEventListener("storage", (e) => {
  if (e.key === "color-scheme") schemeMeta.content = getStored() ?? "light dark";
});

/* Dialog light-dismiss fallback */
const dialog = $("projectDialog");
$("dialogCloseBtn").addEventListener("click", () => dialog.close());
if (!("closedBy" in HTMLDialogElement.prototype)) {
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) {
      dialog.close();
    }
  });
}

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
    : new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "short", year: "numeric" }).format(d);
};

let toastTimer;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2000);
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

function renderFilters() {
  const projects = state.data.projects;
  const counts = { all: projects.length, active: 0, completed: 0, planned: 0, paused: 0 };
  for (const p of projects) if (counts[p.status] !== undefined) counts[p.status]++;
  const keys = ["all", "active", "planned", "paused", "completed"].filter(
    (k) => k === "all" || counts[k] > 0
  );

  $("statusFilters").replaceChildren(
    ...keys.map((k) => {
      const btn = el("button", "filter-tab", `${STATUS[k]} (${counts[k]})`);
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
  const list = state.data.projects
    .filter((p) => state.filter === "all" || p.status === state.filter)
    .sort((a, b) => (STATUS_ORDER[a.status] ?? 99) - (STATUS_ORDER[b.status] ?? 99));

  $("projectsGrid").replaceChildren(
    ...list.map((p, idx) => {
      const card = el("article", "project-card");

      const top = el("div", "card-top");
      top.append(
        el("span", "card-index", `${String(idx + 1).padStart(2, "0")} · ${(p.category || "Projekt").toUpperCase()}`),
        el("span", `status-tag status--${p.status}`, STATUS[p.status] ?? p.status)
      );

      const titleBtn = el("button", "card-title-btn", p.title);
      titleBtn.type = "button";
      titleBtn.addEventListener("click", () => openDialog(p, idx + 1));

      const summary = el("p", "card-summary", p.summary);

      const stack = el("ul", "stack-list");
      for (const tag of p.tags ?? []) stack.append(el("li", "stack-chip", tag));

      const progress = makeProgress(p.progress ?? 0, p.status);

      const actions = el("div", "card-actions");
      const ext = el("div", "card-ext-links");
      if (p.links?.demo) {
        const a = el("a", "text-link", "Live-Demo ↗");
        a.href = p.links.demo; a.target = "_blank"; a.rel = "noopener noreferrer";
        ext.append(a);
      }
      if (p.links?.repo) {
        const a = el("a", "text-link", "Code ↗");
        a.href = p.links.repo; a.target = "_blank"; a.rel = "noopener noreferrer";
        ext.append(a);
      }
      if (!ext.children.length) {
        ext.append(el("span", "mono-meta", `Stand ${fmtDate(p.updatedAt)}`));
      }

      const detailBtn = el("button", "detail-link-btn", "Details →");
      detailBtn.type = "button";
      detailBtn.addEventListener("click", () => openDialog(p, idx + 1));

      actions.append(ext, detailBtn);
      card.append(top, titleBtn, summary, stack, progress, actions);
      return card;
    })
  );
}

function openDialog(p, num) {
  $("dialogMeta").replaceChildren(
    el("span", "", `${String(num).padStart(2, "0")} · ${(p.category || "").toUpperCase()}`),
    el("span", `status-tag status--${p.status}`, STATUS[p.status] ?? p.status),
    el("span", "", `Update ${fmtDate(p.updatedAt)}`)
  );
  $("dialogTitle").textContent = p.title;
  $("dialogDescription").textContent = p.description || p.summary;
  $("dialogProgressWrap").replaceChildren(makeProgress(p.progress ?? 0, p.status));

  $("dialogTags").replaceChildren(...(p.tags ?? []).map((t) => el("li", "stack-chip", t)));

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
  if (p.links?.demo) {
    const a = el("a", "action-btn action-btn--primary action-btn--sm", "Live-Demo öffnen ↗");
    a.href = p.links.demo; a.target = "_blank"; a.rel = "noopener noreferrer";
    links.push(a);
  }
  if (p.links?.repo) {
    const a = el("a", "action-btn action-btn--sm", "Repository / Code ↗");
    a.href = p.links.repo; a.target = "_blank"; a.rel = "noopener noreferrer";
    links.push(a);
  }
  if (p.links?.docs) {
    const a = el("a", "action-btn action-btn--sm", "Dokumentation ↗");
    a.href = p.links.docs; a.target = "_blank"; a.rel = "noopener noreferrer";
    links.push(a);
  }

  $("dialogLinks").hidden = !links.length;
  $("dialogLinks").replaceChildren(...links);
  dialog.showModal();
}

async function init() {
  const res = await fetch("./data/site-data.json");
  const data = await res.json();
  state.data = data;

  const { profile, site, projects, importantInfos } = data;
  document.title = `${profile.name} — Projekte & Profil`;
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
  $("aboutLocation").textContent = profile.location || "Deutschland";
  $("focusList").textContent = (profile.focusAreas ?? []).join(" · ");

  const emailBtn = $("emailBtn");
  $("emailText").textContent = profile.email;
  emailBtn.setAttribute("aria-label", `E-Mail-Adresse kopieren: ${profile.email}`);
  let copiedTimer;
  emailBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      emailBtn.dataset.copied = "true";
      clearTimeout(copiedTimer);
      copiedTimer = setTimeout(() => { delete emailBtn.dataset.copied; }, 1800);
      toast("E-Mail kopiert");
    } catch {
      toast("Kopieren nicht möglich");
    }
  });

  const socials = (profile.socialLinks ?? []).map((s) => {
    const a = el("a", "action-btn", `${s.label} ↗`);
    a.href = s.url; a.target = "_blank"; a.rel = "noopener noreferrer";
    return a;
  });
  if (profile.cvUrl) {
    const cv = el("a", "action-btn", "Lebenslauf (PDF) ↗");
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
        const a = el("a", "text-link", `${info.linkLabel || "Öffnen"} ↗`);
        a.href = info.url; a.target = "_blank"; a.rel = "noopener noreferrer";
        a.style.fontSize = "0.86rem";
        card.append(a);
      }
      return card;
    })
  );

  $("footerCopy").textContent = `© ${new Date().getFullYear()} ${profile.name}`;
  $("footerUpdated").textContent = site.lastUpdated ? `Stand: ${fmtDate(site.lastUpdated)}` : "";
}

init();
