(() => {
  const state = {
    lang: "de",
    source: "asset",
    data: null,
    selectedProjectId: null,
    dirty: false
  };

  const el = {
    loginView: document.getElementById("loginView"),
    dashboardView: document.getElementById("dashboardView"),
    loginForm: document.getElementById("loginForm"),
    passwordInput: document.getElementById("passwordInput"),
    loginSubmitBtn: document.getElementById("loginSubmitBtn"),
    logoutBtn: document.getElementById("logoutBtn"),
    statusBanner: document.getElementById("statusBanner"),
    langSelect: document.getElementById("langSelect"),
    sourceBadge: document.getElementById("sourceBadge"),
    saveBtn: document.getElementById("saveBtn"),
    exportBtn: document.getElementById("exportBtn"),
    resetBtn: document.getElementById("resetBtn"),
    projectSelect: document.getElementById("projectSelect"),
    addProjectBtn: document.getElementById("addProjectBtn"),
    deleteProjectBtn: document.getElementById("deleteProjectBtn"),
    projTitle: document.getElementById("projTitle"),
    projStatus: document.getElementById("projStatus"),
    projCategory: document.getElementById("projCategory"),
    projTags: document.getElementById("projTags"),
    projSummary: document.getElementById("projSummary"),
    projDescription: document.getElementById("projDescription"),
    projHighlights: document.getElementById("projHighlights"),
    projLiveUrl: document.getElementById("projLiveUrl"),
    projRepoUrl: document.getElementById("projRepoUrl"),
    newLogDate: document.getElementById("newLogDate"),
    newLogText: document.getElementById("newLogText"),
    addLogBtn: document.getElementById("addLogBtn"),
    logsList: document.getElementById("logsList"),
    imageUploadInput: document.getElementById("imageUploadInput"),
    imageCaptionInput: document.getElementById("imageCaptionInput"),
    uploadImageBtn: document.getElementById("uploadImageBtn"),
    imagesList: document.getElementById("imagesList"),
    profRole: document.getElementById("profRole"),
    profLocation: document.getElementById("profLocation"),
    profMainFocus: document.getElementById("profMainFocus"),
    profEmail: document.getElementById("profEmail"),
    profStatusText: document.getElementById("profStatusText"),
    profBio: document.getElementById("profBio"),
    nowList: document.getElementById("nowList"),
    addNowBtn: document.getElementById("addNowBtn"),
    timelineList: document.getElementById("timelineList"),
    addTimelineBtn: document.getElementById("addTimelineBtn")
  };

  function showStatus(msg, type = "ok") {
    el.statusBanner.textContent = msg;
    el.statusBanner.className = `status-banner is-visible ${type === "err" ? "is-err" : "is-ok"}`;
  }

  function clearStatus() {
    el.statusBanner.className = "status-banner";
    el.statusBanner.textContent = "";
  }

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  function markDirty() {
    state.dirty = true;
    el.saveBtn.textContent = "Speichern & live schalten *";
  }

  function clearDirty() {
    state.dirty = false;
    el.saveBtn.textContent = "Speichern & live schalten";
  }

  function getSelectedProject() {
    if (!state.data?.projects?.length) return null;
    return state.data.projects.find((p) => p.id === state.selectedProjectId) || state.data.projects[0];
  }

  async function apiFetch(url, options = {}) {
    const res = await fetch(url, { credentials: "same-origin", ...options });
    const contentType = res.headers.get("Content-Type") || "";
    const body = contentType.includes("application/json") ? await res.json() : await res.text();
    if (!res.ok) {
      const msg = typeof body === "object" && body?.error ? body.error : `HTTP ${res.status}`;
      throw new Error(msg);
    }
    return body;
  }

  async function checkSession() {
    try {
      const res = await apiFetch("/api/admin/session");
      if (res.authenticated) {
        el.loginView.hidden = true;
        el.dashboardView.hidden = false;
        el.logoutBtn.hidden = false;
        await loadData(state.lang);
      } else {
        el.loginView.hidden = false;
        el.dashboardView.hidden = true;
        el.logoutBtn.hidden = true;
      }
    } catch (err) {
      showStatus(`Fehler beim Prüfen der Session: ${err.message}`, "err");
    }
  }

  async function loadData(lang) {
    clearStatus();
    const res = await apiFetch(`/api/admin/site-data?lang=${encodeURIComponent(lang)}`);
    state.lang = lang;
    state.source = res.source;
    state.data = res.data;
    el.sourceBadge.textContent = res.source === "kv" ? "Quelle: KV (Live-Bearbeitung)" : "Quelle: Git-Standard";
    clearDirty();

    if (!state.data.projects.some((p) => p.id === state.selectedProjectId)) {
      state.selectedProjectId = state.data.projects[0]?.id || null;
    }

    renderAll();
  }

  function renderAll() {
    renderProjectSelect();
    renderSelectedProject();
    renderProfile();
    renderNowList();
    renderTimelineList();
  }

  function renderProjectSelect() {
    el.projectSelect.innerHTML = "";
    for (const p of state.data.projects || []) {
      const opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = `${p.title} (${p.status})`;
      if (p.id === state.selectedProjectId) opt.selected = true;
      el.projectSelect.appendChild(opt);
    }
  }

  function renderSelectedProject() {
    const proj = getSelectedProject();
    if (!proj) return;
    state.selectedProjectId = proj.id;

    el.projTitle.value = proj.title || "";
    el.projStatus.value = proj.status || "active";
    el.projCategory.value = proj.category || "";
    el.projTags.value = (proj.tags || []).join(", ");
    el.projSummary.value = proj.summary || "";
    el.projDescription.value = proj.description || "";
    el.projHighlights.value = (proj.highlights || []).join("\n");
    el.projLiveUrl.value = proj.links?.live || "";
    el.projRepoUrl.value = proj.links?.repo || "";

    renderLogs(proj);
    renderImages(proj);
  }

  function renderLogs(proj) {
    el.logsList.innerHTML = "";
    const updates = proj.updates || [];
    if (!updates.length) {
      el.logsList.innerHTML = '<p class="muted">Noch keine Log-Einträge vorhanden.</p>';
      return;
    }

    updates.forEach((entry, idx) => {
      const row = document.createElement("div");
      row.className = "list-item";

      const grid = document.createElement("div");
      grid.className = "field-grid";

      const dateField = document.createElement("div");
      dateField.className = "field";
      const dateLbl = document.createElement("label");
      dateLbl.textContent = "Datum";
      const dateInput = document.createElement("input");
      dateInput.type = "date";
      dateInput.value = entry.date || "";
      dateInput.addEventListener("input", () => {
        entry.date = dateInput.value;
        markDirty();
      });
      dateField.append(dateLbl, dateInput);

      const textField = document.createElement("div");
      textField.className = "field";
      textField.style.gridColumn = "span 2";
      const textLbl = document.createElement("label");
      textLbl.textContent = "Text";
      const textArea = document.createElement("textarea");
      textArea.style.minHeight = "64px";
      textArea.value = entry.text || "";
      textArea.addEventListener("input", () => {
        entry.text = textArea.value;
        markDirty();
      });
      textField.append(textLbl, textArea);

      grid.append(dateField, textField);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-danger";
      delBtn.textContent = "Eintrag entfernen";
      delBtn.addEventListener("click", () => {
        proj.updates.splice(idx, 1);
        markDirty();
        renderLogs(proj);
      });

      row.append(grid, delBtn);
      el.logsList.appendChild(row);
    });
  }

  function renderImages(proj) {
    el.imagesList.innerHTML = "";
    const images = proj.images || [];
    if (!images.length) {
      el.imagesList.innerHTML = '<p class="muted">Noch keine Bilder hinterlegt.</p>';
      return;
    }

    images.forEach((img, idx) => {
      const row = document.createElement("div");
      row.className = "img-row";

      const thumb = document.createElement("img");
      thumb.src = img.src;
      thumb.alt = img.alt || "";

      const fields = document.createElement("div");
      const capField = document.createElement("div");
      capField.className = "field";
      const capLbl = document.createElement("label");
      capLbl.textContent = "Bildunterschrift";
      const capIn = document.createElement("input");
      capIn.type = "text";
      capIn.value = img.caption || "";
      capIn.addEventListener("input", () => {
        img.caption = capIn.value;
        markDirty();
      });
      capField.append(capLbl, capIn);

      const altField = document.createElement("div");
      altField.className = "field";
      altField.style.marginBottom = "0";
      const altLbl = document.createElement("label");
      altLbl.textContent = "Alt-Text (Barrierefreiheit)";
      const altIn = document.createElement("input");
      altIn.type = "text";
      altIn.value = img.alt || "";
      altIn.addEventListener("input", () => {
        img.alt = altIn.value;
        markDirty();
      });
      altField.append(altLbl, altIn);

      fields.append(capField, altField);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-danger";
      delBtn.textContent = "Entfernen";
      delBtn.addEventListener("click", () => {
        proj.images.splice(idx, 1);
        markDirty();
        renderImages(proj);
      });

      row.append(thumb, fields, delBtn);
      el.imagesList.appendChild(row);
    });
  }

  function renderProfile() {
    const p = state.data.profile || {};
    el.profRole.value = p.role || "";
    el.profLocation.value = p.location || "";
    el.profMainFocus.value = p.mainFocus || "";
    el.profEmail.value = p.email || "";
    el.profStatusText.value = p.statusText || "";
    el.profBio.value = p.bio || "";
  }

  function renderNowList() {
    el.nowList.innerHTML = "";
    const items = state.data.now || [];
    items.forEach((item, idx) => {
      const box = document.createElement("div");
      box.className = "list-item";

      const grid = document.createElement("div");
      grid.className = "field-grid";

      const tField = document.createElement("div");
      tField.className = "field";
      tField.innerHTML = "<label>Titel</label>";
      const tIn = document.createElement("input");
      tIn.value = item.title || "";
      tIn.addEventListener("input", () => { item.title = tIn.value; markDirty(); });
      tField.appendChild(tIn);

      const dField = document.createElement("div");
      dField.className = "field";
      dField.innerHTML = "<label>Datum</label>";
      const dIn = document.createElement("input");
      dIn.type = "date";
      dIn.value = item.updatedAt || "";
      dIn.addEventListener("input", () => { item.updatedAt = dIn.value; markDirty(); });
      dField.appendChild(dIn);

      grid.append(tField, dField);

      const descField = document.createElement("div");
      descField.className = "field";
      descField.innerHTML = "<label>Beschreibung</label>";
      const descIn = document.createElement("textarea");
      descIn.style.minHeight = "68px";
      descIn.value = item.description || "";
      descIn.addEventListener("input", () => { item.description = descIn.value; markDirty(); });
      descField.appendChild(descIn);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-danger";
      delBtn.textContent = "Entfernen";
      delBtn.addEventListener("click", () => {
        state.data.now.splice(idx, 1);
        markDirty();
        renderNowList();
      });

      box.append(grid, descField, delBtn);
      el.nowList.appendChild(box);
    });
  }

  function renderTimelineList() {
    el.timelineList.innerHTML = "";
    const items = state.data.timeline || [];
    items.forEach((item, idx) => {
      const box = document.createElement("div");
      box.className = "list-item";

      const grid = document.createElement("div");
      grid.className = "field-grid";

      const dField = document.createElement("div");
      dField.className = "field";
      dField.innerHTML = "<label>Datum / Zeitraum</label>";
      const dIn = document.createElement("input");
      dIn.value = item.date || "";
      dIn.addEventListener("input", () => { item.date = dIn.value; markDirty(); });
      dField.appendChild(dIn);

      const tField = document.createElement("div");
      tField.className = "field";
      tField.innerHTML = "<label>Titel</label>";
      const tIn = document.createElement("input");
      tIn.value = item.title || "";
      tIn.addEventListener("input", () => { item.title = tIn.value; markDirty(); });
      tField.appendChild(tIn);

      grid.append(dField, tField);

      const descField = document.createElement("div");
      descField.className = "field";
      descField.innerHTML = "<label>Beschreibung</label>";
      const descIn = document.createElement("textarea");
      descIn.style.minHeight = "68px";
      descIn.value = item.description || "";
      descIn.addEventListener("input", () => { item.description = descIn.value; markDirty(); });
      descField.appendChild(descIn);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-danger";
      delBtn.textContent = "Entfernen";
      delBtn.addEventListener("click", () => {
        state.data.timeline.splice(idx, 1);
        markDirty();
        renderTimelineList();
      });

      box.append(grid, descField, delBtn);
      el.timelineList.appendChild(box);
    });
  }

  // Bind project form inputs
  function bindProjectField(inputEl, updater) {
    inputEl.addEventListener("input", () => {
      const proj = getSelectedProject();
      if (!proj) return;
      updater(proj, inputEl.value);
      markDirty();
    });
  }

  bindProjectField(el.projTitle, (p, v) => { p.title = v; renderProjectSelect(); });
  bindProjectField(el.projStatus, (p, v) => { p.status = v; renderProjectSelect(); });
  bindProjectField(el.projCategory, (p, v) => { p.category = v; });
  bindProjectField(el.projTags, (p, v) => {
    p.tags = v.split(",").map((s) => s.trim()).filter(Boolean);
  });
  bindProjectField(el.projSummary, (p, v) => { p.summary = v; });
  bindProjectField(el.projDescription, (p, v) => { p.description = v; });
  bindProjectField(el.projHighlights, (p, v) => {
    p.highlights = v.split("\n").map((s) => s.trim()).filter(Boolean);
  });
  bindProjectField(el.projLiveUrl, (p, v) => {
    p.links = p.links || {};
    if (v.trim()) p.links.live = v.trim();
    else delete p.links.live;
  });
  bindProjectField(el.projRepoUrl, (p, v) => {
    p.links = p.links || {};
    if (v.trim()) p.links.repo = v.trim();
    else delete p.links.repo;
  });

  // Bind profile inputs
  function bindProfileField(inputEl, key) {
    inputEl.addEventListener("input", () => {
      state.data.profile = state.data.profile || {};
      state.data.profile[key] = inputEl.value;
      markDirty();
    });
  }
  bindProfileField(el.profRole, "role");
  bindProfileField(el.profLocation, "location");
  bindProfileField(el.profMainFocus, "mainFocus");
  bindProfileField(el.profEmail, "email");
  bindProfileField(el.profStatusText, "statusText");
  bindProfileField(el.profBio, "bio");

  // Event listeners
  el.loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearStatus();
    el.loginSubmitBtn.disabled = true;
    try {
      await apiFetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: el.passwordInput.value })
      });
      el.passwordInput.value = "";
      await checkSession();
    } catch (err) {
      showStatus(err.message, "err");
    } finally {
      el.loginSubmitBtn.disabled = false;
    }
  });

  el.logoutBtn.addEventListener("click", async () => {
    await apiFetch("/api/admin/logout", { method: "POST" });
    state.data = null;
    await checkSession();
  });

  el.langSelect.addEventListener("change", async () => {
    if (state.dirty && !confirm("Ungespeicherte Änderungen verwerfen und Sprache wechseln?")) {
      el.langSelect.value = state.lang;
      return;
    }
    await loadData(el.langSelect.value);
  });

  el.projectSelect.addEventListener("change", () => {
    state.selectedProjectId = el.projectSelect.value;
    renderSelectedProject();
  });

  el.addProjectBtn.addEventListener("click", () => {
    const title = prompt("Name des neuen Projekts:");
    if (!title || !title.trim()) return;
    const id = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || `projekt-${Date.now()}`;
    const newProj = {
      id,
      title: title.trim(),
      summary: "",
      description: "",
      highlights: [],
      images: [],
      status: "active",
      category: "",
      tags: [],
      startedAt: todayIso(),
      updatedAt: todayIso(),
      links: {},
      updates: []
    };
    state.data.projects.unshift(newProj);
    state.selectedProjectId = newProj.id;
    markDirty();
    renderProjectSelect();
    renderSelectedProject();
  });

  el.deleteProjectBtn.addEventListener("click", () => {
    const proj = getSelectedProject();
    if (!proj) return;
    if (!confirm(`Projekt "${proj.title}" wirklich entfernen?`)) return;
    state.data.projects = state.data.projects.filter((p) => p.id !== proj.id);
    state.selectedProjectId = state.data.projects[0]?.id || null;
    markDirty();
    renderProjectSelect();
    renderSelectedProject();
  });

  el.addLogBtn.addEventListener("click", () => {
    const proj = getSelectedProject();
    if (!proj) return;
    const text = el.newLogText.value.trim();
    if (!text) return;
    const date = el.newLogDate.value || todayIso();
    proj.updates = proj.updates || [];
    proj.updates.unshift({ date, text });
    proj.updatedAt = date;
    el.newLogText.value = "";
    markDirty();
    renderLogs(proj);
  });

  el.uploadImageBtn.addEventListener("click", async () => {
    const proj = getSelectedProject();
    if (!proj) return;
    const file = el.imageUploadInput.files?.[0];
    if (!file) {
      showStatus("Bitte zuerst eine Bilddatei auswählen.", "err");
      return;
    }
    el.uploadImageBtn.disabled = true;
    clearStatus();
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await apiFetch("/api/admin/upload", { method: "POST", body: form });
      const caption = el.imageCaptionInput.value.trim();
      proj.images = proj.images || [];
      proj.images.push({
        src: res.url,
        alt: caption || proj.title,
        caption
      });
      el.imageUploadInput.value = "";
      el.imageCaptionInput.value = "";
      markDirty();
      renderImages(proj);
      showStatus("Bild hochgeladen! Vergiss nicht, oben auf „Speichern & live schalten“ zu klicken.", "ok");
    } catch (err) {
      showStatus(`Upload fehlgeschlagen: ${err.message}`, "err");
    } finally {
      el.uploadImageBtn.disabled = false;
    }
  });

  el.addNowBtn.addEventListener("click", () => {
    state.data.now = state.data.now || [];
    state.data.now.unshift({ title: "Neuer Fokus", description: "", updatedAt: todayIso() });
    markDirty();
    renderNowList();
  });

  el.addTimelineBtn.addEventListener("click", () => {
    state.data.timeline = state.data.timeline || [];
    state.data.timeline.unshift({ date: todayIso(), title: "Neuer Meilenstein", description: "" });
    markDirty();
    renderTimelineList();
  });

  el.saveBtn.addEventListener("click", async () => {
    if (!state.data) return;
    el.saveBtn.disabled = true;
    clearStatus();
    try {
      await apiFetch(`/api/admin/site-data?lang=${encodeURIComponent(state.lang)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state.data)
      });
      state.source = "kv";
      el.sourceBadge.textContent = "Quelle: KV (Live-Bearbeitung)";
      clearDirty();
      showStatus("Gespeichert! Änderungen sind sofort live auf colin-buck.dev.", "ok");
    } catch (err) {
      showStatus(`Speichern fehlgeschlagen: ${err.message}`, "err");
    } finally {
      el.saveBtn.disabled = false;
    }
  });

  el.exportBtn.addEventListener("click", () => {
    if (!state.data) return;
    const blob = new Blob([JSON.stringify(state.data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = state.lang === "en" ? "site-data.en.json" : "site-data.json";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  el.resetBtn.addEventListener("click", async () => {
    if (!confirm(`Live-Bearbeitungen für "${state.lang}" verwerfen und wieder den Git-Standard verwenden?`)) return;
    try {
      await apiFetch(`/api/admin/site-data?lang=${encodeURIComponent(state.lang)}`, { method: "DELETE" });
      await loadData(state.lang);
      showStatus("Auf Git-Standard zurückgesetzt.", "ok");
    } catch (err) {
      showStatus(`Zurücksetzen fehlgeschlagen: ${err.message}`, "err");
    }
  });

  document.querySelectorAll(".admin-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".admin-tab").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      const target = btn.dataset.tab;
      document.querySelectorAll(".tab-panel").forEach((panel) => {
        panel.hidden = panel.id !== `tab-${target}`;
      });
    });
  });

  window.addEventListener("beforeunload", (e) => {
    if (state.dirty || el.newLogText.value.trim().length > 0) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  el.newLogDate.value = todayIso();
  checkSession();
})();
