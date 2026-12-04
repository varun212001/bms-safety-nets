document.addEventListener("DOMContentLoaded", () => {
  // Footer year
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  // Mobile navigation toggle
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("main-nav");

  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(isOpen));
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Contact form validation
  const form = document.getElementById("contact-form");
  const status = document.getElementById("form-status");

  if (form) {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const rules = {
      name: (v) => (v.trim() ? "" : "Please enter your name."),
      email: (v) => (emailPattern.test(v.trim()) ? "" : "Please enter a valid email address."),
      message: (v) => (v.trim().length >= 10 ? "" : "Please provide some project details (at least 10 characters)."),
    };

    const setError = (field, message) => {
      const row = field.closest(".form-row");
      const errorEl = form.querySelector(`.error-msg[data-for="${field.name}"]`);
      row.classList.toggle("has-error", Boolean(message));
      if (errorEl) errorEl.textContent = message;
    };

    form.querySelectorAll("input, textarea").forEach((field) => {
      field.addEventListener("blur", () => {
        if (rules[field.name]) setError(field, rules[field.name](field.value));
      });
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      let valid = true;

      Object.keys(rules).forEach((name) => {
        const field = form.elements[name];
        const message = rules[name](field.value);
        setError(field, message);
        if (message) valid = false;
      });

      if (!valid) {
        status.textContent = "Please correct the highlighted fields.";
        status.className = "form-status error";
        return;
      }

      // Replace with a real submission endpoint (e.g. Formspree, Netlify Forms or your own backend).
      status.textContent = "Thank you! Your enquiry has been received. We will be in touch shortly.";
      status.className = "form-status success";
      form.reset();
    });
  }
});
