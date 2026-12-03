import { projectDetails } from "./portfolio-data.js";

function svRow(term, value, url) {
  if (!value) return "";
  const val = url
    ? `<a href="${url}" target="_blank" rel="noopener">${value}</a>`
    : value;
  return `<div><dt>${term}</dt><dd>${val}</dd></div>`;
}

function renderStaticProjects() {
  const body = document.getElementById("svBody");
  if (!body) return;
  body.innerHTML = projectDetails
    .map((d, i) => {
      const rows = [
        svRow("Role", d.role),
        svRow("Timeline", d.timeline),
        svRow("Platform", d.platform, d.platformUrl),
        svRow("Tech Stack", d.tech),
        svRow("Problem", d.problem),
        svRow("Solution", d.solution),
        svRow("Impact", d.metrics)
      ].join("");
      const highlights =
        d.highlights && d.highlights.length
          ? `<ul class="sv-highlights">${d.highlights
              .map((h) => `<li>${h}</li>`)
              .join("")}</ul>`
          : "";
      const links =
        d.links && d.links.length
          ? `<div class="sv-links">${d.links
              .map((l) => `<a href="${l.url}" target="_blank" rel="noopener">${l.label}</a>`)
              .join("")}</div>`
          : "";
      return `
        <article class="sv-card${i === 0 ? " sv-about" : ""}">
          <header class="sv-card-head">
            <h3 class="sv-card-title">${d.title}</h3>
            <p class="sv-card-type">${d.type}</p>
          </header>
          <p class="sv-card-desc">${d.desc}</p>
          ${rows ? `<dl class="sv-meta">${rows}</dl>` : ""}
          ${highlights}
          ${links}
        </article>
      `;
    })
    .join("");
}

function setupStaticView() {
  const view = document.getElementById("staticView");
  const toggle = document.getElementById("projectsToggle");
  const close = document.getElementById("svClose");
  if (!view || !toggle) return;
  let lastFocus = null;

  function open() {
    lastFocus = document.activeElement;
    renderStaticProjects();
    view.hidden = false;
    requestAnimationFrame(() => view.classList.add("is-open"));
    if (close) close.focus();
  }

  function shut() {
    view.classList.remove("is-open");
    window.setTimeout(() => {
      view.hidden = true;
    }, 180);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  toggle.addEventListener("click", open);
  if (close) close.addEventListener("click", shut);
  view.addEventListener("click", (event) => {
    if (event.target === view) shut();
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !view.hidden) shut();
  });
}

setupStaticView();
