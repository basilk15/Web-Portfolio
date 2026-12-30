const header = document.querySelector("header");
const menu = document.querySelector(".menu");
const links = [...document.querySelectorAll("nav a")];
const sections = links.map((link) => document.querySelector(link.hash));
const motion = matchMedia("(prefers-reduced-motion: no-preference)");
const scenery = document.querySelector(".scenery");
const contact = document.querySelector("#contact");

const theme = document.querySelector(".theme");
const root = document.documentElement;
const themeColor = document.querySelector('meta[name="theme-color"]');

function applyTheme(night) {
  root.classList.toggle("night", night);
  theme.setAttribute("aria-pressed", String(night));
  theme.title = night ? "Switch to daylight" : "Switch to night mode";
  themeColor.content = night ? "#0b1726" : "#f9f7f1";
}
applyTheme(root.classList.contains("night"));
theme.hidden = false;
theme.addEventListener("click", () => {
  const night = !root.classList.contains("night");
  const change = () => {
    applyTheme(night);
    try {
      localStorage.setItem("portfolio-night", night ? "yes" : "no");
    } catch {}
  };
  if (!motion.matches || !document.startViewTransition) return change();
  const rect = theme.getBoundingClientRect();
  root.style.setProperty("--source-x", rect.left + rect.width / 2 + "px");
  root.style.setProperty("--source-y", rect.top + rect.height / 2 + "px");
  document.startViewTransition(change);
});

function toggleMenu(open) {
  header.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}
menu.addEventListener("click", () => toggleMenu(!header.classList.contains("open")));
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && header.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});
header.addEventListener("focusout", (event) => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) toggleMenu(false);
});

// Stack contour lines from back to front, letting the nearer ridges hide the far slopes.
const terrain = document.querySelector(".terrain");
const ridges = terrain.querySelector(".ridges");
function peak(distance, width) {
  return Math.exp(-(Math.abs(distance / width) ** 1.45));
}
for (let row = 0; row < 38; row++) {
  const ridge = document.createElementNS(terrain.namespaceURI, "path");
  const depth = row / 37;
  const points = [];
  for (let x = 0; x <= 560; x += 4) {
    const summit = 149 * peak(x - 289 + row * 1.65, 78) * peak(row - 4, 16);
    const left = 89 * peak(x - 116 - row, 65) * peak(row - 11, 14);
    const right = 120 * peak(x - 437 + row * 1.6, 73) * peak(row - 15, 15);
    const rock =
      10 * Math.sin(x * 0.08 + depth * 3) + 6 * Math.cos(x * 0.17 - depth * 4) + 4 * Math.sin(x * 0.31);
    const y = 202 + row * 3.7 - summit - left - right + rock * (1 - depth);
    points.push(x + "," + y.toFixed(1));
  }
  ridge.setAttribute("d", "M" + points.join(" ") + " V360 H0 Z");
  ridges.appendChild(ridge);
}

const projects = [...document.querySelectorAll(".project")];
let queued = false;
function paintScroll() {
  queued = false;
  const height = window.innerHeight;
  const map = terrain.getBoundingClientRect();
  const ascent = (height - map.top) / (height * 0.42 + map.height * 0.4);
  terrain.style.setProperty("--ascent", motion.matches ? Math.min(1, Math.max(0, ascent)) : 1);
  const top = height * 0.32;
  const progress = scrollY / Math.max(1, document.documentElement.scrollHeight - height);
  header.style.setProperty("--progress", Math.max(0, Math.min(1, progress)));
  for (const project of projects) {
    const rect = project.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > height) continue;
    const offset = motion.matches ? (height - rect.height - rect.top * 2) * 0.033 : 0;
    project.style.setProperty("--float", Math.max(-22, Math.min(22, offset)) + "px");
  }
  const index = sections.findLastIndex((section) => section.getBoundingClientRect().top <= top);
  const atEnd = contact.getBoundingClientRect().top < window.innerHeight * 0.6;
  links.forEach((link, i) => {
    if (index === i && !atEnd) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
  header.classList.toggle("solid", scrollY > 35);
  if (scrollY <= sections[0].offsetHeight) {
    scenery.style.setProperty("--drift", motion.matches ? Math.max(0, scrollY) * 0.16 + "px" : "0px");
  }
}
function onScroll() {
  if (!queued) requestAnimationFrame(paintScroll);
  queued = true;
}
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);
motion.addEventListener("change", onScroll);
paintScroll();

// Maintain links from the previous portfolio.
function openSection() {
  const target = document.getElementById(location.hash.slice(1));
  if (target instanceof HTMLDetailsElement) target.open = true;
  if (location.hash === "#projects") document.getElementById("work").scrollIntoView();
}
window.addEventListener("hashchange", openSection);
openSection();

if ("IntersectionObserver" in window && motion.matches) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (!motion.matches || entry.boundingClientRect.top < 0) continue;
        entry.target.animate(
          [
            { opacity: 0, transform: "translateY(32px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 740, easing: "cubic-bezier(.2,.75,.25,1)" },
        );
      }
    },
    { threshold: 0.06 },
  );
  document
    .querySelectorAll("h2,.description,.offer>div,.portrait,.history article,.archive,footer .email")
    .forEach((el) => observer.observe(el));
}

const sound = document.querySelector("audio");
const toggle = document.querySelector(".audio");
const label = document.querySelector("#sound");
sound.volume = 0.55;
function syncSound() {
  toggle.setAttribute("aria-pressed", String(!sound.paused));
  label.textContent = sound.paused ? "Sound off" : "Sound on";
}
sound.addEventListener("playing", syncSound);
sound.addEventListener("pause", syncSound);
toggle.addEventListener("click", async () => {
  if (!sound.paused) return sound.pause();
  try {
    await sound.play();
  } catch {
    label.textContent = "Retry sound";
  }
});
const address = document.querySelector(".email a");
const feedback = document.querySelector(".email small");
document.querySelector(".email button").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(address.href.slice(7));
    feedback.textContent = "Email copied";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(address);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    feedback.textContent = "Select Copy to copy this address";
  }
  setTimeout(() => {
    feedback.textContent = "";
  }, 3000);
});

// Preview the real homepages without navigating away from the portfolio.
const viewer = document.querySelector("#viewer");
const stage = viewer.querySelector(".viewer-stage");
const sizeButtons = viewer.querySelectorAll("[data-size]");
const title = viewer.querySelector("#viewer-title");
const visit = viewer.querySelector("a");
const counter = viewer.querySelector(".counter");
let current = 0;
let size = "desktop";

function showShot(direction = 0) {
  current = (current + direction + projects.length) % projects.length;
  const project = projects[current];
  title.textContent = project.querySelector("h3").textContent;
  counter.textContent = current + 1 + " / " + projects.length;
  visit.href = project.querySelector(".line-link").href;
  sizeButtons.forEach((button) => button.setAttribute("aria-pressed", button.dataset.size === size));

  const shot = new Image();
  shot.alt = title.textContent + " " + size + " homepage";
  shot.draggable = false;
  shot.addEventListener(
    "load",
    () => {
      if (motion.matches && shot.isConnected) {
        shot.animate(
          [
            { opacity: 0.35, transform: "translateX(" + direction * 45 + "px) scale(.97)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 400, easing: "cubic-bezier(.2,.75,.25,1)" },
        );
      }
    },
    { once: true },
  );
  shot.src = "assets/" + project.dataset.shot + (size === "mobile" ? "-mobile" : "") + ".webp";
  stage.replaceChildren(shot);
}

// Keep the illustration visible until both responsive captures are ready.
const autoPreview = matchMedia("(max-width:800px), (hover:none), (pointer:coarse)");
function setupInlinePreview(project, art) {
  const swap = project.querySelector(".swap");
  const shots = [...art.querySelectorAll(".site-shots img")];
  let selected = false;
  let timer;
  let observing = false;

  function update() {
    const ready = shots.every((image) => image.complete && image.naturalWidth);
    art.classList.toggle("revealed", selected && ready);
    swap.querySelector("span").textContent = selected ? "Show art" : "Show site";
  }
  function reveal(value) {
    clearTimeout(timer);
    selected = value;
    update();
  }
  shots.forEach((image) => image.addEventListener("load", update));
  art.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "touch") reveal(true);
  });
  art.addEventListener("pointerleave", () => {
    if (!autoPreview.matches && !art.matches(":focus-visible")) reveal(false);
  });
  art.addEventListener("focus", () => {
    if (art.matches(":focus-visible")) reveal(true);
  });
  art.addEventListener("blur", () => {
    if (!autoPreview.matches && !art.matches(":hover")) reveal(false);
  });
  swap.hidden = false;
  swap.addEventListener("click", () => reveal(!selected));

  // Touch users see each site once on entry. Only reset when the artwork leaves the screen.
  if (!("IntersectionObserver" in window)) {
    reveal(autoPreview.matches);
    return;
  }
  const entryObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[entries.length - 1];
      if (!autoPreview.matches) return;
      if (!entry.isIntersecting) {
        observing = false;
        reveal(false);
      } else if (!observing && entry.intersectionRatio >= 0.5) {
        observing = true;
        if (!motion.matches) reveal(true);
        else timer = setTimeout(() => reveal(true), 550);
      }
    },
    { threshold: [0, 0.5] },
  );
  function useInputMode() {
    entryObserver.disconnect();
    observing = false;
    reveal(false);
    if (autoPreview.matches) entryObserver.observe(art);
  }
  autoPreview.addEventListener("change", useInputMode);
  useInputMode();
}

projects.forEach((project, index) => {
  const art = project.querySelector(".visual");
  setupInlinePreview(project, art);

  if (!viewer.showModal) return;
  for (const link of [art, project.querySelector(".preview-link")]) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      current = index;
      size = matchMedia("(orientation: portrait)").matches ? "mobile" : "desktop";
      showShot();
      viewer.showModal();
    });
  }
});

viewer.querySelector(".close").addEventListener("click", () => viewer.close());
viewer.querySelector(".prev").addEventListener("click", () => showShot(-1));
viewer.querySelector(".next").addEventListener("click", () => showShot(1));
sizeButtons.forEach((button) =>
  button.addEventListener("click", () => {
    if (size === button.dataset.size) return;
    size = button.dataset.size;
    showShot();
  }),
);
viewer.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") showShot(-1);
  if (event.key === "ArrowRight") showShot(1);
});
let swipeStart;
stage.addEventListener(
  "touchstart",
  (event) => {
    swipeStart = event.touches.length === 1 ? event.touches[0] : null;
  },
  { passive: true },
);
stage.addEventListener("touchend", (event) => {
  if (!swipeStart) return;
  const dx = event.changedTouches[0].clientX - swipeStart.clientX;
  const dy = event.changedTouches[0].clientY - swipeStart.clientY;
  if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) showShot(dx < 0 ? 1 : -1);
  swipeStart = null;
});
