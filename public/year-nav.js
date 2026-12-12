// Year-to-year nav shown on every holiday card (React pages and the static archives).
// To add a year: append it to YEARS. Cards live at /<year>; / redirects to the latest.
;(() => {
  const YEARS = [2023, 2024, 2025]

  const match = location.pathname.match(/^\/(\d{4})(?:\/|$)/)
  if (!match || document.querySelector("year-nav")) return
  const current = Number(match[1])

  // Custom element + shadow DOM so each card's CSS can't restyle the nav (and vice versa).
  const host = document.createElement("year-nav")
  host.setAttribute("role", "navigation")
  host.setAttribute("aria-label", "Holiday cards by year")
  const root = host.attachShadow({ mode: "open" })

  const links = YEARS.map((y) =>
    y === current
      ? `<a aria-current="page" href="/${y}">${y}</a>`
      : `<a href="/${y}">${y}</a>`
  ).join("")

  root.innerHTML = `
    <style>
      :host {
        position: fixed;
        top: 12px;
        left: 12px;
        z-index: 90; /* below each card's modals and quiz overlay */
        font: inherit; /* pick up each card's own font */
      }
      .pill {
        display: flex;
        gap: 2px;
        padding: 4px;
        border-radius: 999px;
        background: rgba(20, 20, 24, 0.55);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        box-shadow: 0 1px 6px rgba(0, 0, 0, 0.25);
      }
      a {
        color: rgba(255, 255, 255, 0.85);
        text-decoration: none;
        font-size: 13px;
        line-height: 1;
        letter-spacing: 0.02em;
        padding: 6px 10px;
        border-radius: 999px;
        transition: background 0.15s, color 0.15s;
      }
      a:hover { background: rgba(255, 255, 255, 0.15); color: #fff; }
      a:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
      a[aria-current="page"] { background: #fff; color: #141418; font-weight: 700; }
    </style>
    <div class="pill">${links}</div>`

  document.body.appendChild(host)
})()
