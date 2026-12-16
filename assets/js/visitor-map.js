(() => {
  const map = document.getElementById("visitor-map");
  if (!map) return;

  // Count only the deployed homepage. Do not forward paths or query strings.
  if (location.hostname === "liang-zhengyang.github.io") {
    const counter = new Image();
    counter.referrerPolicy = "origin";
    counter.src = "https://librecounter.org/hidden.svg";
  }

  const svg = map.querySelector("svg");
  const land = map.querySelector(".countries");
  const markers = map.querySelector(".markers");
  const summary = map.querySelector(".visitor-counts");
  const names = typeof Intl.DisplayNames === "function"
    ? new Intl.DisplayNames(["en"], { type: "region" }) : null;

  function draw(parent, tag, attrs) {
    const el = document.createElementNS(svg.namespaceURI, tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    parent.append(el);
    return el;
  }

  function label(code, count, detail = false) {
    const row = document.createElement("span");
    const name = names ? names.of(code) : code;
    const flag = new Image();
    flag.alt = "";
    flag.referrerPolicy = "no-referrer";
    flag.onerror = () => flag.remove();
    flag.src = "https://flagcdn.com/w40/" + code.toLowerCase() + ".png";
    const value = document.createElement("strong");
    value.textContent = count.toLocaleString("en-US");
    if (detail) value.textContent += count === 1 ? " visit" : " visits";
    const region = document.createElement("span");
    region.textContent = name;
    if (!detail) region.dataset.abbreviation = code;
    row.append(flag, region, value);
    row.title = name;
    return row;
  }

  async function json(url) {
    const response = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer" });
    if (!response.ok) throw new Error("Visitor map HTTP " + response.status);
    return response.json();
  }

  async function loadMap() {
    // Natural Earth v5.1.2, 110m country outlines + 50m label points for small
    // regions, preprojected with d3.geoNaturalEarth1 into a 960 × 440 viewBox.
    const geometry = await json(map.dataset.geometry);
    const shapes = {};
    for (const [code, region] of Object.entries(geometry)) {
      if (region.d) shapes[code] = draw(land, "path", { d: region.d });
    }
    map.hidden = false;

    // The scheduled snapshot can be empty while the first visits are collected.
    const stats = await json(map.dataset.stats);
    const countries = Object.entries(stats)
      .filter(([code, count]) => /^[A-Z]{2}$/.test(code) && Number.isSafeInteger(count) && count > 0)
      .sort((a, b) => b[1] - a[1]);
    if (!countries.length) return;

    const maximum = countries[0][1];
    // Draw smaller markers last so nearby, less frequent countries remain visible.
    for (const [code, count] of countries.slice().reverse()) {
      if (!geometry[code]) continue;
      if (shapes[code]) shapes[code].dataset.country = code;
      const { x, y } = geometry[code];
      const pin = draw(markers, "g", { transform: "translate(" + x + " " + y + ")", "data-country": code });
      const radius = 6 + 8 * Math.sqrt(count / maximum);
      draw(pin, "circle", { r: radius * 1.85 });
      draw(pin, "circle", { r: radius });
    }

    const leaders = countries.slice(0, 3).map(([code, count]) => label(code, count));
    summary.replaceChildren(...leaders);
    let selected;
    function select(code) {
      if (code === selected) return;
      selected = code;
      svg.querySelectorAll(".active").forEach(el => el.classList.remove("active"));
      if (!code) return summary.replaceChildren(...leaders);
      svg.querySelectorAll('[data-country="' + code + '"]').forEach(el => el.classList.add("active"));
      summary.replaceChildren(label(code, stats[code], true));
    }
    function inspect(event) {
      const target = event.target.closest("[data-country]");
      select(target ? target.dataset.country : null);
    }
    svg.addEventListener("pointerover", event => {
      if (event.pointerType !== "touch") inspect(event);
    });
    svg.addEventListener("pointerleave", event => {
      if (event.pointerType !== "touch") select(null);
    });
    svg.addEventListener("click", inspect);
  }

  loadMap().catch(error => console.warn("Visitor map unavailable", error));
})();
