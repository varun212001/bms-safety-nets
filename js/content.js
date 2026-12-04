(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const assetUrl = (path) => /^https?:\/\//i.test(String(path ?? ""))
    ? String(path)
    : "/" + String(path ?? "").replace(/^\/+/, "");
  const isVideo = (path, type) => type === "video" || /\.(mp4|webm|mov)$/i.test(String(path ?? ""));
  const setText = (id, value) => {
    const el = $(id);
    if (el) el.textContent = value ?? "";
  };
  const setHtml = (id, html) => {
    const el = $(id);
    if (el) el.innerHTML = html;
  };
  const list = (items, toHtml) => (items || []).map(toHtml).join("");

  function render(content) {
    const brand = content.brand || {};
    const hero = content.hero || {};
    const services = content.services || {};
    const process = content.process || {};
    const projects = content.projects || {};
    const about = content.about || {};
    const testimonials = content.testimonials || {};
    const contact = content.contact || {};

    document.title = `${brand.name} | ${brand.tagline}`;
    const logo = $("site-logo");
    if (logo) {
      logo.src = assetUrl(brand.logo);
      logo.alt = `${brand.name} logo`;
    }
    const icon = document.querySelector('link[rel="icon"]');
    if (icon) icon.href = assetUrl(brand.logo);
    setHtml("footer-text", `&copy; ${new Date().getFullYear()} ${esc(brand.footerText)}`);

    const home = $("home");
    if (home && hero.background) {
      home.style.backgroundImage =
        `linear-gradient(120deg, rgba(7, 24, 48, 0.7) 35%, rgba(7, 24, 48, 0.25)), url("${assetUrl(hero.background)}")`;
    }
    setText("hero-eyebrow", hero.eyebrow);
    setText("hero-title", hero.title);
    setText("hero-lead", hero.lead);
    setHtml("hero-stats", list(hero.stats, (s) => `<li><strong>${esc(s.value)}</strong><span>${esc(s.label)}</span></li>`));

    setText("services-eyebrow", services.eyebrow);
    setText("services-title", services.title);
    setText("services-intro", services.intro);
    setHtml("services-grid", list(services.items, (s) => `
          <article class="card">
            <h3>${esc(s.title)}</h3>
            <p>${esc(s.text)}</p>
          </article>`));

    setText("process-eyebrow", process.eyebrow);
    setText("process-title", process.title);
    setText("process-intro", process.intro);
    setHtml("process-steps", list(process.steps, (s, i) => `
          <li>
            <span class="step-num">${i + 1}</span>
            <h3>${esc(s.title)}</h3>
            <p>${esc(s.text)}</p>
          </li>`));

    setText("projects-eyebrow", projects.eyebrow);
    setText("projects-title", projects.title);
    setText("projects-intro", projects.intro);
    setHtml("projects-grid", list(projects.items, (p) => {
      const media = !p.media
        ? ""
        : isVideo(p.media, p.type)
          ? `<video controls muted playsinline preload="metadata" src="${esc(assetUrl(p.media))}" aria-label="${esc(p.title)}"></video>`
          : `<img src="${esc(assetUrl(p.media))}" alt="${esc(p.title)}" loading="lazy">`;
      return `
          <figure class="project">
            <div class="project-img">${media}</div>
            <figcaption>
              <h3>${esc(p.title)}</h3>
              <p>${esc(p.text)}</p>
            </figcaption>
          </figure>`;
    }));

    setText("about-eyebrow", about.eyebrow);
    setText("about-title", about.title);
    setHtml("about-paragraphs", list(about.paragraphs, (t) => `<p>${esc(t)}</p>`));
    setHtml("about-checklist", list(about.checklist, (t) => `<li>${esc(t)}</li>`));

    setText("testimonials-eyebrow", testimonials.eyebrow);
    setText("testimonials-title", testimonials.title);
    setHtml("testimonials-grid", list(testimonials.items, (t) => `
          <blockquote class="testimonial">
            <p>&ldquo;${esc(t.quote)}&rdquo;</p>
            <footer>&mdash; ${esc(t.author)}</footer>
          </blockquote>`));

    setText("contact-eyebrow", contact.eyebrow);
    setText("contact-title", contact.title);
    setText("contact-intro", contact.intro);
    setHtml("contact-details", `
            <li><strong>Phone:</strong> <a href="tel:${esc(String(contact.phone ?? "").replace(/[^+\d]/g, ""))}">${esc(contact.phone)}</a></li>
            <li><strong>Email:</strong> <a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></li>
            <li><strong>Address:</strong> ${esc(contact.address)}</li>
            <li><strong>Hours:</strong> ${esc(contact.hours)}</li>`);

    const select = $("service");
    if (select) {
      select.innerHTML = `<option value="">Select a service</option>` +
        list(services.items, (s) => `<option>${esc(s.title)}</option>`);
    }
  }

  fetch("/api/content", { cache: "no-store" })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then(render)
    .catch((err) => console.error("Could not load site content:", err));
})();
