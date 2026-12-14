(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const audio = $("#audio");
  const playButton = $("#playButton");
  const seekBar = $("#seekBar");
  const currentTime = $("#currentTime");
  const duration = $("#duration");
  const toast = $("#toast");
  let toastTimer = 0;

  $("#year").textContent = String(new Date().getFullYear());

  const revealTargets = document.querySelectorAll(".hero-copy,.hero-art,.content-section");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries, currentObserver) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-visible");
        currentObserver.unobserve(entry.target);
      }
    }, { threshold: 0.08, rootMargin: "0px 0px -35px 0px" });
    revealTargets.forEach((element) => observer.observe(element));
  } else {
    revealTargets.forEach((element) => element.classList.add("is-visible"));
  }

  const navLinks = [...document.querySelectorAll(".nav-link")];
  const sections = navLinks.map((link) => $(link.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        navLinks.forEach((link) => {
          const active = link.getAttribute("href") === "#" + entry.target.id;
          link.classList.toggle("active", active);
          if (active) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      }
    }, { rootMargin: "-25% 0px -60% 0px" });
    sections.forEach((section) => navObserver.observe(section));
  }

  function notify(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2200);
  }

  function formatTime(value) {
    if (!Number.isFinite(value) || value < 0) return "0:00";
    const minutes = Math.floor(value / 60);
    const seconds = Math.floor(value % 60).toString().padStart(2, "0");
    return minutes + ":" + seconds;
  }

  function syncAudio() {
    const total = Number.isFinite(audio.duration) ? audio.duration : 0;
    const current = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
    seekBar.value = total > 0 ? String((current / total) * 100) : "0";
    currentTime.textContent = formatTime(current);
    duration.textContent = formatTime(total);
  }

  playButton.addEventListener("click", async () => {
    if (audio.paused) {
      try {
        await audio.play();
      } catch {
        notify("Не удалось запустить аудио");
      }
    } else {
      audio.pause();
    }
  });

  audio.addEventListener("loadedmetadata", syncAudio);
  audio.addEventListener("timeupdate", syncAudio);
  audio.addEventListener("durationchange", syncAudio);
  audio.addEventListener("play", () => playButton.setAttribute("aria-pressed", "true"));
  audio.addEventListener("pause", () => playButton.setAttribute("aria-pressed", "false"));
  audio.addEventListener("ended", () => {
    playButton.setAttribute("aria-pressed", "false");
    syncAudio();
  });
  audio.addEventListener("error", () => notify("Аудиофайл временно недоступен"));
  seekBar.addEventListener("input", () => {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    audio.currentTime = (Number(seekBar.value) / 100) * audio.duration;
    syncAudio();
  });
  audio.volume = 0.8;
  syncAudio();

  document.addEventListener("keydown", (event) => {
    if (event.code !== "Space") return;
    const target = event.target;
    if (target instanceof HTMLElement && (
      target.isContentEditable ||
      ["INPUT", "TEXTAREA", "BUTTON", "A"].includes(target.tagName)
    )) return;
    event.preventDefault();
    playButton.click();
  });
})();