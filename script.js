/* =========================================================
   From Street to Sea – page script
   What this file does:
     1. Builds the little picture charts (houses, dots, fish)
     2. Counts numbers up from zero when a page opens
     3. Draws the animated cutaway picture on the home page
     4. Runs the live butt counter and the travelling butt
     5. Switches between pages (the site is one HTML file)
     6. Flips the myth cards
     7. Runs the butt calculator
     8. Runs the "count the butts on your street" tool
   ========================================================= */

(function () {
  // Short helpers for finding elements on the page
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  // Repeat a bit of HTML a number of times
  const repeat = (count, makeItem) =>
    Array.from({ length: count }, (_, i) => makeItem(i)).join("");

  // Respect people who have asked their computer for less animation
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Starts fast, slows down at the end
  const easeOut = (t) => 1 - (1 - t) ** 3;


  /* ---------- 0. Language (Vietnamese by default) ---------- */
  // The text in index.html is written in both languages already.
  // These are the extra words that this script writes itself.

  let lang = document.documentElement.lang === "en" ? "en" : "vi";

  const words = {
    vi: {
      locale: "vi-VN",
      siteTitle: "Từ phố ra biển",
      description: "Đầu lọc thuốc lá bị vứt bừa đi về đâu, chúng gây hại thế nào cho đất, nước, động vật và con người, và Việt Nam có thể làm gì. Mỗi con số đều dẫn tới nguồn của nó.",
      switchLabel: "Chuyển sang tiếng Anh",
      bigUnits: [" nghìn tỷ", " tỷ", " triệu"],
      claimsChecked: (n) => `Đã kiểm tra ${n} trên 5 khẳng định`,
      allChecked: "Đã kiểm tra cả năm. Hãy chia sẻ phiên bản chính xác.",
      flipPrompt: "Lật từng thẻ để xem bằng chứng nói gì.",
      buttsIn: (years) => `đầu lọc trong ${years === 1 ? "một năm" : years + " năm"}`,
      calcSum: (people, perDay, years, butts) =>
        `${people} người × ${perDay} điếu/ngày × 365 ngày × ${years} năm = ${butts} đầu lọc`,
      timesMore: (ratio, name) => `gấp ${ratio} lần ${name}`,
      percentOf: (percent, name) => `bằng ${percent}% ${name}`,
      aboutSame: (name) => `xấp xỉ ${name}`,
      hanoiAverage: "mức trung bình Hà Nội (0,125)",
      worldAverage: "mức trung bình thế giới (0,24)",
      density: (value, hanoi, world) => `${value} đầu lọc/m²: ${hanoi} và ${world}.`,
      countError: "Hãy nhập số đầu lọc bạn đếm được và diện tích lớn hơn 0 m².",
    },
    en: {
      locale: "en-US",
      siteTitle: "From Street to Sea",
      description: "Where littered cigarette butts go, what they do to soil, water, wildlife and people, and what Vietnam can do about it. Every figure links to its source.",
      switchLabel: "Switch to Vietnamese",
      bigUnits: [" trillion", " billion", " million"],
      claimsChecked: (n) => `${n} of 5 claims checked`,
      allChecked: "All five checked. Share the accurate versions.",
      flipPrompt: "Flip each card to see what the evidence says.",
      buttsIn: (years) => `butts in ${years === 1 ? "one year" : years + " years"}`,
      calcSum: (people, perDay, years, butts) =>
        `${people} ${people === "1" ? "person" : "people"} × ${perDay} a day × 365 days × ${years} ${years === 1 ? "year" : "years"} = ${butts} butts`,
      timesMore: (ratio, name) => `${ratio} times ${name}`,
      percentOf: (percent, name) => `${percent}% of ${name}`,
      aboutSame: (name) => `about the same as ${name}`,
      hanoiAverage: "the Hanoi average (0.125)",
      worldAverage: "the world average (0.24)",
      density: (value, hanoi, world) => `${value} butts per m²: ${hanoi} and ${world}.`,
      countError: "Enter how many butts you counted and an area bigger than 0 m².",
    },
  };

  const t = () => words[lang];

  // Format a number the local way: 3.650 / 0,45 in Vietnamese, 3,650 / 0.45 in English
  const formatNumber = (value, options) => value.toLocaleString(t().locale, options);


  /* ---------- 1. Little picture charts ---------- */

  // 31 houses: one in 31 smoking fires killed someone
  $("#houses").innerHTML = repeat(31, (i) =>
    `<svg class="${i === 30 ? "hit" : ""}" style="--index:${i}" viewBox="0 0 26 24" aria-hidden="true">` +
    `<use href="#house-icon"/></svg>`
  );

  // 100 dots: 45 of every 100 Vietnamese men smoked in 2015
  $("#dots").innerHTML = repeat(100, (i) =>
    `<i class="${i < 45 ? "filled" : ""}" style="--index:${i}"></i>`
  );

  // 10 fish: half of them die
  $("#fish").innerHTML = repeat(10, (i) => {
    const swimTime = (2 + (i * 0.37) % 1.4).toFixed(2);
    return `<svg class="${i >= 5 ? "dead" : ""}" style="--index:${i};--swim-time:${swimTime}s" viewBox="0 0 60 34" aria-hidden="true">` +
      `<use href="#fish-icon"/></svg>`;
  });

  // Number each bar in a chart so they grow one after another
  for (const panel of $$(".panel")) {
    panel.querySelectorAll(".bar-track i").forEach((bar, i) => {
      bar.style.setProperty("--row", i);
    });
  }


  /* ---------- 2. Count numbers up from zero ---------- */

  function countUp(container) {
    for (const el of container.querySelectorAll(".count-up")) {
      // Remember the real text the first time we see it
      if (!el.dataset.text) el.dataset.text = el.textContent;
      const finalText = el.dataset.text;

      // Split "giảm 57%" into "giảm ", "57" and "%"
      const match = finalText.match(/^(\D*?)(\d[\d.,]*\d|\d)(\D*)$/);
      cancelAnimationFrame(el.animationFrame);

      if (!match || reduceMotion) {
        el.textContent = finalText;
        continue;
      }

      // Vietnamese writes 15.000 and 2,86; English writes 15,000 and 2.86
      const isVietnamese = el.lang === "vi";
      const thousandsMark = isVietnamese ? "." : ",";
      const decimalMark = isVietnamese ? "," : ".";
      const locale = isVietnamese ? "vi-VN" : "en-US";

      const [, before, numberText, after] = match;
      const [wholePart, decimalPart = ""] = numberText.split(decimalMark);
      const target = parseFloat(wholePart.split(thousandsMark).join("") + "." + (decimalPart || "0"));
      const decimals = decimalPart.length;
      const useThousands = wholePart.includes(thousandsMark);
      const startTime = performance.now();
      const duration = 1200;

      const format = (value) => useThousands
        ? value.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
        : value.toFixed(decimals).replace(".", decimalMark);

      const step = (now) => {
        const progress = Math.min(1, (now - startTime) / duration);
        if (progress < 1) {
          el.textContent = before + format(target * easeOut(progress)) + after;
          el.animationFrame = requestAnimationFrame(step);
        } else {
          el.textContent = finalText;
        }
      };

      el.textContent = before + (0).toFixed(decimals) + after;
      el.animationFrame = requestAnimationFrame(step);
    }
  }


  /* ---------- 3. The cutaway picture on the home page ---------- */
  // It is drawn in JavaScript so it fits any screen width exactly.

  const scene = $("#scene");
  let route = null;        // the dashed path the butt follows
  let routeLength = 0;
  let traveller = null;    // the butt that moves along the path

  function drawScene() {
    const width = scene.clientWidth;
    const height = scene.clientHeight;
    if (!width || !height) return;

    // Where each layer starts (these match the colour bands in styles.css)
    const groundY = height * 0.2;
    const soilTop = height * 0.34;
    const waterTop = height * 0.6;
    const seaTop = height * 0.8;

    // Leave room on the left for the "Street / Soil / ..." labels
    const gutter = Math.max(16, width * 0.05);
    const labelSpace = gutter + (width < 600 ? 62 : 86);

    // A random number maker that gives the same numbers every time,
    // so the soil doesn't jump around when the window is resized
    let seed = 11;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;

    // Where things go across the picture
    const stoolX = Math.max(labelSpace + 20, width * 0.15);
    const buttX = Math.max(labelSpace + 84, width * 0.27);
    const holeX = Math.max(labelSpace + 152, width * 0.43);
    const riverX = Math.max(holeX + 44, width * 0.64);
    const seaX = Math.min(width - 30, Math.max(riverX + 44, width * 0.86));
    const holeHalfWidth = 30;

    const n = (value) => value.toFixed(1);   // round to 1 decimal place
    let svg = "";

    // Colours and the cigarette filter pattern
    svg += `<defs>
      <linearGradient id="sea-gradient" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#1f5fd1"/>
        <stop offset="1" stop-color="#0f3484"/>
      </linearGradient>
      <pattern id="filter-pattern" width="8" height="8" patternUnits="userSpaceOnUse">
        <rect width="8" height="8" fill="#ff7a1a"/>
        <circle cx="2.5" cy="2.5" r="1.1" fill="#c2410c"/>
        <circle cx="6.2" cy="6" r=".9" fill="#e0600f"/>
      </pattern>
    </defs>`;

    // Sea
    svg += `<rect x="0" y="${n(seaTop)}" width="${width}" height="${n(height - seaTop)}" fill="url(#sea-gradient)"/>`;

    // Pavement edge highlight and shadow
    svg += `<rect x="0" y="${n(groundY)}" width="${width}" height="2" fill="#fff" fill-opacity=".5"/>`;
    svg += `<rect x="0" y="${n(soilTop - 3)}" width="${width}" height="3" fill="#000" fill-opacity=".12"/>`;

    // Lines between paving stones
    for (let x = labelSpace + 20; x < width; x += 58) {
      if (Math.abs(x - holeX) < holeHalfWidth + 8) continue;
      svg += `<line x1="${n(x)}" y1="${n(groundY + 3)}" x2="${n(x)}" y2="${n(soilTop - 3)}" stroke="currentColor" stroke-opacity=".18"/>`;
    }

    // A gap in the pavement where the butt falls into the soil
    svg += `<rect x="${n(holeX - holeHalfWidth)}" y="${n(groundY)}" width="${holeHalfWidth * 2}" height="${n(soilTop - groundY + 1)}" fill="#8a4a24"/>`;

    // Lumps in the soil
    for (let i = 0; i < 46; i++) {
      const x = labelSpace + random() * (width - labelSpace);
      const y = soilTop + 8 + random() * (waterTop - soilTop - 16);
      const r = 2 + random() * 5;
      const colour = random() < 0.5 ? "#b0663a" : "#5e2f15";
      svg += `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(r)}" ry="${n(r * 0.7)}" fill="${colour}"/>`;
    }

    // Two small clover plants growing out of the gap
    const clover = (x, stemHeight) =>
      `<path d="M${n(x)} ${n(groundY)}q-3 ${n(-stemHeight / 2)} 0 ${n(-stemHeight)}" stroke="#2f9e44" stroke-width="2.5" fill="none"/>` +
      `<g fill="#51cf66">` +
      `<circle cx="${n(x - 5)}" cy="${n(groundY - stemHeight - 3)}" r="5.5"/>` +
      `<circle cx="${n(x + 5)}" cy="${n(groundY - stemHeight - 3)}" r="5.5"/>` +
      `<circle cx="${n(x)}" cy="${n(groundY - stemHeight - 10)}" r="5.5"/>` +
      `</g>`;
    svg += `<g class="sway">${clover(holeX - 10, 22)}</g>`;
    svg += `<g class="sway" style="animation-delay:-1.3s">${clover(holeX + 10, 15)}</g>`;

    // Their short, stunted roots
    svg += `<path d="M${n(holeX - 10)} ${n(groundY + 2)}q-6 14-2 26M${n(holeX - 10)} ${n(groundY + 10)}q8 8 6 18M${n(holeX + 10)} ${n(groundY + 2)}q4 10-1 20" stroke="#f1d3a8" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;

    // Ripples in the river
    for (let k = 0; k < 3; k++) {
      const y = waterTop + (seaTop - waterTop) * (0.3 + k * 0.22);
      let d = `M${n(labelSpace)} ${n(y)}`;
      for (let x = labelSpace; x < width + 28; x += 28) d += "q7 -4 14 0t14 0";
      svg += `<path class="wave" style="animation-duration:${3 + k * 0.7}s" d="${d}" stroke="#fff" stroke-opacity=".2" stroke-width="1.5" fill="none"/>`;
    }

    // Heights used by the route and the fish
    const seaRestY = (seaTop + height) / 2 + 4;
    const riverY = (waterTop + seaTop) / 2;
    const soilMiddleY = (soilTop + waterTop) / 2;

    // Fish in the sea: [across, down, size, swim time]
    const fishList = [
      [0.34, 0.42, 1, 2.6], [0.5, 0.72, 0.8, 3.1], [0.6, 0.3, 0.9, 2.2],
      [0.74, 0.66, 1.1, 2.9], [0.95, 0.4, 0.75, 2.4], [0.44, 0.86, 0.7, 3.4],
    ];
    const fishColours = ["#ffd447", "#ff8fb4", "#7fd8ff"];
    fishList.forEach(([across, down, size, swimTime], i) => {
      const x = Math.max(labelSpace + 24, across * width);
      const y = seaTop + down * (height - seaTop);
      if (Math.abs(x - seaX) < 46 && Math.abs(y - seaRestY) < 22) return; // don't cover the butt
      if (x > width - 20) return;
      svg += `<g transform="translate(${n(x)} ${n(y)}) scale(${size})">` +
        `<path class="swim" style="--swim-time:${swimTime}s" d="M-14 0c5-7 15-9 23-4l7-5v18l-7-5C1 9-9 7-14 0z" fill="${fishColours[i % 3]}" fill-opacity=".9"/></g>`;
    });

    // Red plastic stool
    const stoolHeight = Math.min(46, groundY * 0.62);
    svg += `<ellipse cx="${n(stoolX)}" cy="${n(groundY + 2)}" rx="30" ry="4" fill="#000" fill-opacity=".14"/>`;
    svg += `<path d="M${n(stoolX - 22)} ${n(groundY - stoolHeight)}h44l5 ${n(stoolHeight)}h-11l-3 ${n(-stoolHeight * 0.42)}h-26l-3 ${n(stoolHeight * 0.42)}h-11z" fill="#e63946"/>`;
    svg += `<rect x="${n(stoolX - 24)}" y="${n(groundY - stoolHeight - 5)}" width="48" height="7" rx="2.5" fill="#ff5a5f"/>`;

    // The lit cigarette butt on the pavement
    const buttY = groundY - 5;
    svg += `<ellipse cx="${n(buttX + 4)}" cy="${n(groundY + 1)}" rx="24" ry="3" fill="#000" fill-opacity=".14"/>`;
    svg += `<rect x="${n(buttX - 14)}" y="${n(buttY - 4)}" width="11" height="9" fill="#f6f3ec" stroke="#cfc8bb" stroke-width=".8"/>`;
    svg += `<rect x="${n(buttX - 3)}" y="${n(buttY - 4.5)}" width="26" height="10" rx="2" fill="url(#filter-pattern)"/>`;
    svg += `<rect x="${n(buttX - 18)}" y="${n(buttY - 3.5)}" width="5" height="8" rx="2" fill="#8d877d"/>`;

    // Its glowing tip and smoke
    svg += `<circle class="glow" cx="${n(buttX - 18)}" cy="${n(buttY + 0.5)}" r="7.5" fill="#ff3b30" fill-opacity=".3"/>`;
    svg += `<circle cx="${n(buttX - 18)}" cy="${n(buttY + 0.5)}" r="3.2" fill="#ff3b30"/>`;
    for (const [shift, delay] of [[0, 0], [4, 1.2], [-3, 2.4]]) {
      svg += `<path class="smoke" style="--delay:${delay}s" d="M${n(buttX - 19 + shift)} ${n(buttY - 6)}c-8-10 6-14-2-26c-6-9 4-13 0-22" stroke="currentColor" stroke-opacity=".4" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    }

    // The dashed route: pavement → soil → river → sea
    const routePath =
      `M${n(buttX + 24)} ${n(buttY)}` +
      `C${n(buttX + 60)} ${n(groundY - 28)} ${n(holeX - 46)} ${n(groundY - 26)} ${n(holeX - 4)} ${n(groundY + 10)}` +
      `S${n(holeX - 22)} ${n(soilMiddleY - 10)} ${n(holeX + 4)} ${n(soilMiddleY + 8)}` +
      `S${n(holeX + 18)} ${n(waterTop + 6)} ${n(holeX + 40)} ${n(riverY)}` +
      `S${n(riverX - 40)} ${n(riverY + 6)} ${n(riverX)} ${n(riverY)}` +
      `S${n(seaX - 50)} ${n(seaTop + 4)} ${n(seaX)} ${n(seaRestY)}`;
    svg += `<path id="route" class="flow" d="${routePath}" fill="none" stroke="#ff4f8b" stroke-width="3" stroke-dasharray="7 7" stroke-linecap="round"/>`;

    // Faded butts showing where it stops along the way
    const restingButt = (x, y, angle) =>
      `<g transform="translate(${n(x)} ${n(y)}) rotate(${angle})">` +
      `<rect x="-9" y="-3.5" width="7" height="7" fill="#efe9dd"/>` +
      `<rect x="-2" y="-4" width="13" height="8" rx="1.5" fill="url(#filter-pattern)"/></g>`;
    svg += restingButt(holeX + 4, soilMiddleY + 8, 35);
    svg += restingButt(riverX, riverY, -10);
    svg += restingButt(seaX, seaRestY, 20);

    // Plastic microfibres coming off the butts in the river and sea
    for (const [cx, cy] of [[riverX, riverY], [seaX, seaRestY]]) {
      for (let i = 0; i < 7; i++) {
        const angle = random() * 6.283;
        const inner = 12 + random() * 6;
        const outer = inner + 10 + random() * 12;
        const ax = cx + Math.cos(angle) * inner, ay = cy + Math.sin(angle) * inner;
        const bx = cx + Math.cos(angle) * outer, by = cy + Math.sin(angle) * outer;
        svg += `<path class="microfibre" style="--delay:${n(random() * 2)}s" d="M${n(ax)} ${n(ay)}Q${n((ax + bx) / 2 + 4)} ${n((ay + by) / 2 - 4)} ${n(bx)} ${n(by)}" stroke="#f3efe6" stroke-opacity=".7" stroke-width="1.2" fill="none"/>`;
      }
    }

    // The butt that travels along the route
    if (!reduceMotion) {
      svg += `<g id="traveller" opacity="0">` +
        `<rect x="-9" y="-4" width="7" height="8" fill="#f6f3ec"/>` +
        `<rect x="-2" y="-4.5" width="14" height="9" rx="2" fill="url(#filter-pattern)"/></g>`;
    }

    scene.innerHTML = svg;
    route = scene.querySelector("#route");
    routeLength = route ? route.getTotalLength() : 0;
    traveller = scene.querySelector("#traveller");
  }

  // Redraw whenever the picture changes size
  new ResizeObserver(drawScene).observe(scene);


  /* ---------- 4. Live counter and travelling butt ---------- */

  const ticker = $("#ticker");
  const homePage = $("[data-view=home]");
  const pageOpenedAt = performance.now();
  const buttsPerSecond = 4.5e12 / 31557600;   // 4.5 trillion a year ÷ seconds in a year
  let lastTick = -1e9;

  function animationLoop(now) {
    const homeIsShowing = homePage.classList.contains("active");

    // Update the counter (once a second if motion is reduced)
    if (homeIsShowing && now - lastTick >= (reduceMotion ? 1000 : 70)) {
      lastTick = now;
      const secondsOpen = (now - pageOpenedAt) / 1000;
      ticker.textContent = formatNumber(Math.floor(secondsOpen * buttsPerSecond));
      ticker.style.setProperty("--chars", ticker.textContent.length);   // lets the CSS shrink long numbers to fit
    }

    // Move the butt along the route, one trip every 9 seconds
    if (homeIsShowing && traveller && routeLength) {
      const tripTime = 9000;
      const progress = (now % tripTime) / tripTime;
      const distance = progress * routeLength;
      const point = route.getPointAtLength(distance);
      const ahead = route.getPointAtLength(Math.min(routeLength, distance + 1));
      const angle = Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180 / Math.PI;
      traveller.setAttribute("transform", `translate(${point.x.toFixed(1)} ${point.y.toFixed(1)}) rotate(${angle.toFixed(1)})`);

      // Fade in at the start and out at the end
      let opacity = 1;
      if (progress < 0.05) opacity = progress / 0.05;
      else if (progress > 0.93) opacity = (1 - progress) / 0.07;
      traveller.setAttribute("opacity", opacity.toFixed(2));
    }

    requestAnimationFrame(animationLoop);
  }
  requestAnimationFrame(animationLoop);


  /* ---------- 5. Switching pages ---------- */
  // Every page has its own #address. "view" is the big section,
  // "step" is the tab or journey stop inside it.

  const pages = [
    { hash: "home",             view: "home",                vi: "Trang chủ",                     en: "Home" },
    { hash: "stop-1",           view: "journey",    step: 1, vi: "Điểm 1: đường phố",             en: "Stop 1: the street" },
    { hash: "stop-2",           view: "journey",    step: 2, vi: "Điểm 2: đất",                   en: "Stop 2: the soil" },
    { hash: "stop-3",           view: "journey",    step: 3, vi: "Điểm 3: cống và sông",          en: "Stop 3: drains and rivers" },
    { hash: "stop-4",           view: "journey",    step: 4, vi: "Điểm 4: biển",                  en: "Stop 4: the sea" },
    { hash: "stop-5",           view: "journey",    step: 5, vi: "Điểm 5: quay về với chúng ta",  en: "Stop 5: back to us" },
    { hash: "health",           view: "health",     step: 1, vi: "Sức khỏe: hỏa hoạn",            en: "Health: fire" },
    { hash: "health-children",  view: "health",     step: 2, vi: "Sức khỏe: trẻ em",              en: "Health: children" },
    { hash: "health-chemicals", view: "health",     step: 3, vi: "Sức khỏe: hóa chất",            en: "Health: chemicals" },
    { hash: "vietnam",          view: "vietnam",    step: 1, vi: "Việt Nam: hút thuốc",           en: "Vietnam: smoking" },
    { hash: "vietnam-nearby",   view: "vietnam",    step: 2, vi: "Việt Nam: số đầu lọc quanh ta", en: "Vietnam: butt counts nearby" },
    { hash: "myths",            view: "myths",               vi: "Lầm tưởng",                     en: "Myths" },
    { hash: "calculator",       view: "calculator",          vi: "Tính toán",                     en: "Calculator" },
    { hash: "act",              view: "act",                 vi: "Hành động",                     en: "Take action" },
    { hash: "sources",          view: "sources",             vi: "Nguồn",                         en: "Sources" },
  ];
  let currentIndex = 0;

  // Other addresses that should open a page
  const otherNames = { "": "home", top: "home", journey: "stop-1" };

  const views = $$(".view");
  const navLinks = $$("#links a");
  const indicator = $("#indicator");
  const progressBar = $("#progress");
  const stopBar = $("#stopBar");
  const token = $("#token");
  const prevLink = $("#prevLink");
  const nextLink = $("#nextLink");
  let firstLoad = true;
  let currentPage = null;

  // Slide the coloured line under the current nav link
  function moveIndicator() {
    const current = navLinks.find((link) => link.getAttribute("aria-current") === "page");
    if (!current) {
      indicator.style.width = "0px";
      return;
    }
    indicator.style.width = (current.offsetWidth - 20) + "px";
    indicator.style.transform = `translateX(${current.offsetLeft + 10}px)`;
  }

  // Point the Previous / Next buttons at the pages either side of this one
  function updatePager() {
    const before = pages[currentIndex - 1];
    const after = pages[currentIndex + 1];
    prevLink.hidden = !before;
    if (before) {
      prevLink.href = "#" + before.hash;
      $("#prevTitle").textContent = before[lang];
    }
    nextLink.hidden = !after;
    if (after) {
      nextLink.href = "#" + after.hash;
      $("#nextTitle").textContent = after[lang];
    }
  }

  function showPage() {
    // Work out which page the address is asking for
    let hash = location.hash.slice(1);
    try { hash = decodeURIComponent(hash); } catch (e) { /* leave it as it is */ }
    if (Object.prototype.hasOwnProperty.call(otherNames, hash)) hash = otherNames[hash];

    let index = pages.findIndex((page) => page.hash === hash);
    if (index < 0) index = 0;
    const page = pages[index];
    const previousPage = currentPage;
    currentPage = page;

    // Reset the "visible" animations
    for (const el of $$(".view.visible, .pane.visible")) el.classList.remove("visible");

    // Show the right section
    let target = null;
    for (const view of views) {
      const isThisOne = view.dataset.view === page.view;
      view.classList.toggle("active", isThisOne);
      if (isThisOne) target = view;
    }
    const view = target;

    // Show the right tab or stop inside it
    const panes = [...view.querySelectorAll(".pane")];
    for (const pane of panes) {
      const isThisOne = Number(pane.dataset.step) === page.step;
      pane.classList.toggle("active", isThisOne);
      if (isThisOne) target = pane;
    }

    // Journey: change the background colour and move the butt along the stop bar
    if (page.view === "journey") {
      view.dataset.stop = page.step;
      stopBar.style.setProperty("--stop", page.step);
      for (const link of view.querySelectorAll(".stop-list a")) {
        const step = Number(link.dataset.step);
        link.classList.toggle("done", step < page.step);
        if (step === page.step) link.setAttribute("aria-current", "step");
        else link.removeAttribute("aria-current");
      }
      const movedStop = previousPage && previousPage.view === "journey" && previousPage.step !== page.step;
      if (movedStop && !reduceMotion) {
        token.classList.remove("hop");
        void token.offsetWidth;            // restart the hop animation
        token.classList.add("hop");
      }
    }

    // Highlight the current tab
    for (const tab of view.querySelectorAll(".tabs a")) {
      if (Number(tab.dataset.step) === page.step) tab.setAttribute("aria-current", "page");
      else tab.removeAttribute("aria-current");
    }

    // Highlight the current nav link
    for (const link of navLinks) {
      if (link.dataset.page === page.view) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    moveIndicator();

    // On small screens, scroll the nav so the current link is in view
    const activeLink = navLinks.find((link) => link.dataset.page === page.view);
    const linkBox = $("#links");
    if (activeLink && linkBox.scrollWidth > linkBox.clientWidth) {
      linkBox.scrollTo({
        left: activeLink.offsetLeft - (linkBox.clientWidth - activeLink.offsetWidth) / 2,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    }

    // Progress bar and Previous / Next buttons
    currentIndex = index;
    progressBar.style.width = (index / (pages.length - 1) * 100) + "%";
    updatePager();

    // Fade the new page in
    if (!reduceMotion && !firstLoad) {
      target.classList.remove("entering");
      void target.offsetWidth;
      target.classList.add("entering");
    }

    // Start the bar, dot and number animations
    requestAnimationFrame(() => requestAnimationFrame(() => {
      target.classList.add("visible");
      countUp(target);
    }));

    // Jump to the top and move keyboard focus to the heading
    if (!firstLoad) {
      window.scrollTo(0, 0);
      const heading = target.querySelector("h1, h2");
      if (heading) heading.focus({ preventScroll: true });
    }
    firstLoad = false;
  }

  addEventListener("hashchange", showPage);
  addEventListener("resize", moveIndicator);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveIndicator);

  // Left and right arrow keys go to the previous and next page
  addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const typingInBox = event.target.closest && event.target.closest("input, textarea, select, [contenteditable]");
    if (typingInBox) return;
    if (event.key === "ArrowRight" && !nextLink.hidden) location.hash = nextLink.getAttribute("href");
    else if (event.key === "ArrowLeft" && !prevLink.hidden) location.hash = prevLink.getAttribute("href");
  });

  showPage();


  /* ---------- 6. Myth cards ---------- */

  const checkedCards = new Set();
  const ringFill = $("#ringFill");
  const ringLength = 314.16;   // circumference of the ring (2 × π × 50)

  function updateTally() {
    const checked = checkedCards.size;
    ringFill.style.strokeDashoffset = (ringLength * (1 - checked / 5)).toFixed(2);
    $("#tallyCount").textContent = t().claimsChecked(checked);
    $("#tallyMessage").textContent = checked === 5 ? t().allChecked : t().flipPrompt;
  }

  $$(".card").forEach((card, i) => {
    const front = card.querySelector(".front");
    const back = card.querySelector(".back");
    const frontButton = front.querySelector(".flip-button");
    const backButton = back.querySelector(".flip-button");
    back.inert = true;

    function flip(showBack) {
      card.classList.toggle("flipped", showBack);
      front.inert = showBack;
      back.inert = !showBack;
      frontButton.setAttribute("aria-expanded", String(showBack));

      if (showBack) {
        checkedCards.add(i);
        back.focus({ preventScroll: true });
      } else {
        frontButton.focus({ preventScroll: true });
      }

      updateTally();
    }

    frontButton.addEventListener("click", () => flip(true));
    backButton.addEventListener("click", () => flip(false));
  });


  /* ---------- 7. Butt calculator ---------- */

  const smokersInput = $("#smokers");
  const perDayInput = $("#perDay");
  const yearsInput = $("#years");
  const presetButtons = $$(".presets button");
  const resultBig = $("#resultBig");

  // Turn 54800000 into "54,8 triệu" (or "54.8 million" in English)
  function bigNumber(value) {
    const sizes = [1e12, 1e9, 1e6];
    for (let i = 0; i < sizes.length; i++) {
      if (value >= sizes[i]) {
        const x = value / sizes[i] + 1e-9;
        const rounded = x >= 100 ? Math.round(x) : +x.toFixed(x >= 10 ? 1 : 2);
        return formatNumber(rounded) + t().bigUnits[i];
      }
    }
    return formatNumber(Math.round(value));
  }

  const setText = (id, text) => { $("#" + id).textContent = text; };

  // Animate the big result number from its old value to the new one
  let shownValue = null;
  let resultAnimation = 0;
  function showResult(newValue) {
    cancelAnimationFrame(resultAnimation);
    if (reduceMotion || shownValue === null) {
      resultBig.textContent = bigNumber(newValue);
      shownValue = newValue;
      return;
    }
    const oldValue = shownValue;
    const startTime = performance.now();
    shownValue = newValue;
    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / 500);
      resultBig.textContent = bigNumber(oldValue + (newValue - oldValue) * easeOut(progress));
      if (progress < 1) resultAnimation = requestAnimationFrame(step);
    };
    resultAnimation = requestAnimationFrame(step);
  }

  function calculate() {
    let smokers = Math.round(Number(smokersInput.value));
    if (!(smokers >= 1)) smokers = 1;
    if (smokers > 1e8) smokers = 1e8;
    const perDay = Number(perDayInput.value);
    const years = Number(yearsInput.value);
    const butts = smokers * perDay * 365 * years;

    setText("perDayValue", perDay);
    setText("yearsValue", years);
    showResult(butts);
    setText("resultLabel", t().buttsIn(years));

    setText("strandsResult", bigNumber(butts * 15000));               // 15,000 strands per filter
    setText("fibresResult", bigNumber(butts * 24));                   // 24 fibres in the first 20 seconds
    setText("fishResult", bigNumber(butts));                          // 1 butt per litre kills half the fish
    setText("fleaResult", `${bigNumber(butts * 4)}–${bigNumber(butts * 8)}`); // 1 butt per 4–8 litres for water fleas

    setText("calcSum", t().calcSum(formatNumber(smokers), perDay, years, bigNumber(butts)));

    for (const button of presetButtons) {
      button.setAttribute("aria-pressed", String(Number(button.dataset.people) === smokers));
    }

    // Remember the numbers for next time
    try {
      localStorage.setItem("street-to-sea", JSON.stringify({ p: smokers, c: perDay, y: years }));
    } catch (e) { /* storage might be turned off */ }
  }

  // Load saved numbers
  try {
    const saved = JSON.parse(localStorage.getItem("street-to-sea") || "null");
    if (saved && saved.p) {
      smokersInput.value = saved.p;
      perDayInput.value = saved.c;
      yearsInput.value = saved.y;
    }
  } catch (e) { /* ignore bad saved data */ }

  for (const input of [smokersInput, perDayInput, yearsInput]) {
    input.addEventListener("input", calculate);
  }
  for (const button of presetButtons) {
    button.addEventListener("click", () => {
      smokersInput.value = button.dataset.people;
      calculate();
    });
  }
  calculate();


  /* ---------- 8. Count the butts on your street ---------- */

  const buttsInput = $("#buttsCounted");
  const areaInput = $("#areaChecked");
  const countResult = $("#countResult");

  // "gấp 3,6 lần mức trung bình Hà Nội" / "3.6 times the Hanoi average"
  function compare(density, average, name) {
    const ratio = density / average;
    if (ratio >= 1.05) return t().timesMore(formatNumber(+ratio.toFixed(1), { minimumFractionDigits: 1 }), name);
    if (ratio <= 0.95) return t().percentOf(Math.round(ratio * 100), name);
    return t().aboutSame(name);
  }

  function updateCount() {
    const butts = Number(buttsInput.value);
    const area = Number(areaInput.value);
    if (!(area > 0) || !(butts >= 0) || buttsInput.value === "") {
      countResult.textContent = t().countError;
      return;
    }
    const density = butts / area;
    const shown = formatNumber(density, { maximumSignificantDigits: 3 });
    countResult.textContent = t().density(
      shown,
      compare(density, 0.125, t().hanoiAverage),
      compare(density, 0.24, t().worldAverage)
    );
  }

  buttsInput.addEventListener("input", updateCount);
  areaInput.addEventListener("input", updateCount);
  updateCount();


  /* ---------- 9. The VI / EN switch ---------- */

  // Remember the Vietnamese image descriptions and labels so we can switch back to them
  const altElements = $$("[data-en-alt]");
  const labelElements = $$("[data-en-label]");
  for (const el of altElements) el.dataset.viAlt = el.getAttribute("alt");
  for (const el of labelElements) el.dataset.viLabel = el.getAttribute("aria-label");

  function setLanguage(newLang) {
    lang = newLang;
    document.documentElement.lang = lang;
    try { localStorage.setItem("street-to-sea-lang", lang); } catch (e) { /* storage might be off */ }

    // Page title, description, image descriptions and screen-reader labels
    document.title = t().siteTitle;
    $('meta[name="description"]').setAttribute("content", t().description);
    for (const el of altElements) el.setAttribute("alt", lang === "en" ? el.dataset.enAlt : el.dataset.viAlt);
    for (const el of labelElements) el.setAttribute("aria-label", lang === "en" ? el.dataset.enLabel : el.dataset.viLabel);

    // Text this script writes itself
    updatePager();
    updateTally();
    shownValue = null;   // show the calculator result straight away, without animating
    calculate();
    updateCount();
    lastTick = -1e9;     // redraw the counter in the new number format
    moveIndicator();     // nav links change width
  }

  $("#langSwitch").addEventListener("click", () => setLanguage(lang === "vi" ? "en" : "vi"));
  setLanguage(lang);
})();
