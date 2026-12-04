(() => {
  const TOKEN_KEY = "bms-admin-token";

  const TABS = [
    { id: "brand", label: "Brand & Logo" },
    { id: "hero", label: "Home Hero" },
    { id: "services", label: "Services" },
    { id: "process", label: "How It Works" },
    { id: "projects", label: "Recent Works" },
    { id: "about", label: "About" },
    { id: "testimonials", label: "Testimonials" },
    { id: "contact", label: "Contact" },
  ];

  const LISTS = {
    "hero.stats": { label: "Statistic", template: { value: "", label: "" } },
    "services.items": { label: "Service", template: { title: "New service", text: "" } },
    "process.steps": { label: "Step", template: { title: "New step", text: "" } },
    "projects.items": { label: "Project", template: { title: "New project", text: "", media: "", type: "image" } },
    "testimonials.items": { label: "Testimonial", template: { quote: "", author: "" } },
  };

  const $ = (selector) => document.querySelector(selector);
  const esc = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const isVideo = (path) => /\.(mp4|webm|mov)$/i.test(String(path ?? ""));
  const BLOB_CLIENT_URL = "https://esm.sh/@vercel/blob/client";
  const isAbsoluteUrl = (path) => /^https?:\/\//i.test(String(path ?? ""));
  const mediaUrl = (path) => (isAbsoluteUrl(path) ? String(path) : "/" + String(path ?? "").replace(/^\/+/, ""));
  const safeName = (name) => String(name).replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-100) || "file";

  let content = null;
  let activeTab = TABS[0].id;
  let dirty = false;

  const get = (path) => path.split(".").reduce((obj, key) => (obj == null ? undefined : obj[key]), content);
  const set = (path, value) => {
    const keys = path.split(".");
    const last = keys.pop();
    const target = keys.reduce((obj, key) => obj[key], content);
    target[last] = value;
  };

  const setStatus = (message, isError = false) => {
    const el = $("#save-status");
    el.textContent = message;
    el.className = isError ? "status-error" : "status-ok";
  };

  const markDirty = () => {
    if (dirty) return;
    dirty = true;
    setStatus("Unsaved changes.");
  };

  const field = (path, label, options = {}) => {
    const raw = get(path);
    const hint = options.hint ? `<small>${esc(options.hint)}</small>` : "";
    if (options.multiline) {
      const value = options.lines ? (raw || []).join("\n") : raw ?? "";
      const linesAttr = options.lines ? ' data-lines="true"' : "";
      return `<label class="field"><span>${esc(label)}</span><textarea rows="${options.rows || 3}" data-path="${esc(path)}"${linesAttr}>${esc(value)}</textarea>${hint}</label>`;
    }
    return `<label class="field"><span>${esc(label)}</span><input type="text" data-path="${esc(path)}" value="${esc(raw ?? "")}">${hint}</label>`;
  };

  const mediaField = (path, typePath, label) => {
    const current = get(path) || "";
    const preview = !current
      ? ""
      : isVideo(current)
        ? `<video src="${esc(mediaUrl(current))}" controls muted></video>`
        : `<img src="${esc(mediaUrl(current))}" alt="">`;
    const typeAttr = typePath ? ` data-type-path="${esc(typePath)}"` : "";
    return `<div class="field"><span>${esc(label)}</span>${preview}<input type="file" accept="image/*,video/*" data-upload="${esc(path)}"${typeAttr}><small>${current ? esc(current) : "No file selected."}</small></div>`;
  };

  const listSection = (base, fields) => {
    const { label } = LISTS[base];
    const cards = (get(base) || []).map((_, i) => `
      <div class="item-card">
        <div class="item-head">
          <strong>${label} ${i + 1}</strong>
          <button type="button" class="btn btn-danger btn-small" data-remove="${base}.${i}">Remove</button>
        </div>
        ${fields(`${base}.${i}`)}
      </div>`).join("");
    return `${cards}<button type="button" class="btn btn-outline btn-small" data-add="${base}">+ Add ${label}</button>`;
  };

  const panel = (title, ...parts) => `<section class="panel"><h2>${esc(title)}</h2>${parts.join("")}</section>`;

  const RENDERERS = {
    brand: () => panel(
      "Brand & Logo",
      mediaField("brand.logo", null, "Logo image"),
      field("brand.name", "Brand name"),
      field("brand.tagline", "Tagline (shown in the browser tab)"),
      field("brand.footerText", "Footer text (shown after the copyright year)")
    ),

    hero: () => panel(
      "Home Hero",
      mediaField("hero.background", null, "Background image"),
      field("hero.eyebrow", "Small heading"),
      field("hero.title", "Headline"),
      field("hero.lead", "Intro paragraph", { multiline: true, rows: 4 }),
      "<h3>Statistics</h3>",
      listSection("hero.stats", (p) => field(`${p}.value`, "Value") + field(`${p}.label`, "Label"))
    ),

    services: () => panel(
      "Services",
      field("services.eyebrow", "Small heading"),
      field("services.title", "Section title"),
      field("services.intro", "Intro text", { multiline: true, rows: 2 }),
      "<h3>Service cards</h3>",
      listSection("services.items", (p) =>
        field(`${p}.title`, "Title") + field(`${p}.text`, "Description", { multiline: true, rows: 2 }))
    ),

    process: () => panel(
      "How It Works",
      field("process.eyebrow", "Small heading"),
      field("process.title", "Section title"),
      field("process.intro", "Intro text", { multiline: true, rows: 2 }),
      "<h3>Steps</h3>",
      listSection("process.steps", (p) =>
        field(`${p}.title`, "Title") + field(`${p}.text`, "Description", { multiline: true, rows: 2 }))
    ),

    projects: () => panel(
      "Recent Works",
      field("projects.eyebrow", "Small heading"),
      field("projects.title", "Section title"),
      field("projects.intro", "Intro text", { multiline: true, rows: 2 }),
      "<h3>Projects</h3>",
      listSection("projects.items", (p) =>
        field(`${p}.title`, "Title") +
        field(`${p}.text`, "Description", { multiline: true, rows: 2 }) +
        mediaField(`${p}.media`, `${p}.type`, "Photo or video"))
    ),

    about: () => panel(
      "About",
      field("about.eyebrow", "Small heading"),
      field("about.title", "Section title"),
      field("about.paragraphs", "Paragraphs", { multiline: true, lines: true, rows: 5, hint: "One paragraph per line." }),
      field("about.checklist", "Checklist items", { multiline: true, lines: true, rows: 5, hint: "One item per line." })
    ),

    testimonials: () => panel(
      "Testimonials",
      field("testimonials.eyebrow", "Small heading"),
      field("testimonials.title", "Section title"),
      "<h3>Client quotes</h3>",
      listSection("testimonials.items", (p) =>
        field(`${p}.quote`, "Quote", { multiline: true, rows: 3 }) + field(`${p}.author`, "Author and role"))
    ),

    contact: () => panel(
      "Contact",
      field("contact.eyebrow", "Small heading"),
      field("contact.title", "Section title"),
      field("contact.intro", "Intro text", { multiline: true, rows: 2 }),
      field("contact.phone", "Phone"),
      field("contact.email", "Email"),
      field("contact.address", "Address"),
      field("contact.hours", "Opening hours")
    ),
  };

  const renderNav = () => {
    $("#admin-nav").innerHTML = TABS.map((t) =>
      `<button type="button" data-tab="${t.id}">${esc(t.label)}</button>`).join("");
  };

  const renderTab = () => {
    document.querySelectorAll("[data-tab]").forEach((btn) =>
      btn.classList.toggle("active", btn.dataset.tab === activeTab));
    $("#admin-main").innerHTML = RENDERERS[activeTab]();
  };

  const api = async (url, options = {}) => {
    const headers = { ...(options.headers || {}) };
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(url, { ...options, headers });
    const isJson = (res.headers.get("Content-Type") || "").includes("application/json");
    const data = isJson ? await res.json() : null;

    if (res.status === 401 && url !== "/api/login") {
      sessionStorage.removeItem(TOKEN_KEY);
      showLogin("Your session has ended. Please log in again.");
      throw new Error("Session ended.");
    }
    if (!res.ok) throw new Error(data?.error || `Request failed (${res.status}).`);
    return data;
  };

  const showLogin = (message = "") => {
    $("#app").hidden = true;
    $("#login").hidden = false;
    $("#login-error").textContent = message;
  };

  const showApp = async () => {
    $("#login").hidden = true;
    $("#app").hidden = false;
    try {
      const res = await fetch("/api/content", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      content = await res.json();
      dirty = false;
      setStatus("");
      renderNav();
      renderTab();
    } catch (err) {
      setStatus("Could not load the content. Is the server running?", true);
    }
  };

  const save = async () => {
    setStatus("Saving...");
    try {
      await api("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(content),
      });
      dirty = false;
      setStatus("Saved. The live site is updated.");
    } catch (err) {
      setStatus(err.message, true);
    }
  };

  $("#login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    $("#login-error").textContent = "";
    try {
      const { token } = await api("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: $("#password").value }),
      });
      sessionStorage.setItem(TOKEN_KEY, token);
      $("#password").value = "";
      await showApp();
    } catch (err) {
      $("#login-error").textContent = err.message;
    }
  });

  $("#logout-btn").addEventListener("click", async () => {
    if (dirty && !confirm("You have unsaved changes. Log out anyway?")) return;
    await api("/api/logout", { method: "POST" }).catch(() => {});
    sessionStorage.removeItem(TOKEN_KEY);
    dirty = false;
    showLogin();
  });

  $("#save-btn").addEventListener("click", save);

  $("#admin-nav").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-tab]");
    if (!btn) return;
    activeTab = btn.dataset.tab;
    renderTab();
  });

  const main = $("#admin-main");

  main.addEventListener("input", (event) => {
    const el = event.target;
    if (!el.dataset.path) return;
    const value = el.dataset.lines
      ? el.value.split("\n").map((line) => line.trim()).filter(Boolean)
      : el.value;
    set(el.dataset.path, value);
    markDirty();
  });

  main.addEventListener("click", (event) => {
    const btn = event.target.closest("button");
    if (!btn) return;

    if (btn.dataset.add) {
      const base = btn.dataset.add;
      const list = get(base) || [];
      list.push(structuredClone(LISTS[base].template));
      set(base, list);
      markDirty();
      renderTab();
    } else if (btn.dataset.remove) {
      const keys = btn.dataset.remove.split(".");
      const index = Number(keys.pop());
      get(keys.join(".")).splice(index, 1);
      markDirty();
      renderTab();
    }
  });

  main.addEventListener("change", async (event) => {
    const el = event.target;
    if (!el.dataset.upload || !el.files.length) return;
    const file = el.files[0];
    setStatus("Uploading...");
    try {
      // The file goes straight from the browser to Blob storage. The server only issues a short-lived token.
      const { upload } = await import(BLOB_CLIENT_URL);
      const blob = await upload(`uploads/${safeName(file.name)}`, file, {
        access: "public",
        handleUploadUrl: "/api/upload-token",
        headers: { Authorization: `Bearer ${sessionStorage.getItem(TOKEN_KEY)}` },
        multipart: file.size > 100 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => setStatus(`Uploading... ${Math.round(percentage)}%`),
      });
      const type = file.type.startsWith("video/") || isVideo(file.name) ? "video" : "image";
      set(el.dataset.upload, blob.url);
      if (el.dataset.typePath) set(el.dataset.typePath, type);
      dirty = true;
      renderTab();
      setStatus("Uploaded. Click Save changes to publish.");
    } catch (err) {
      setStatus(err.message, true);
    }
  });

  window.addEventListener("beforeunload", (event) => {
    if (!dirty) return;
    event.preventDefault();
    event.returnValue = "";
  });

  if (sessionStorage.getItem(TOKEN_KEY)) {
    showApp();
  } else {
    showLogin();
  }
})();
