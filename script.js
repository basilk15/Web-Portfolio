const header = document.querySelector("header");
const menu = document.querySelector(".menu");
const links = [...document.querySelectorAll("nav a")];
const sections = links.map((link) => document.querySelector(link.hash));
const motion = matchMedia("(prefers-reduced-motion: no-preference)");
const scenery = document.querySelector(".scenery");
const contact = document.querySelector("#contact");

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

let queued = false;
function paintScroll() {
  queued = false;
  const top = window.innerHeight * 0.32;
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
    .querySelectorAll("h2,.project,.offer>div,.portrait,.history article,.archive,footer .email")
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
