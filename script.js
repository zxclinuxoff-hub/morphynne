(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const root = document.documentElement;
  const body = document.body;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  $("#year").textContent = String(new Date().getFullYear());

  const toast = $("#toast");
  let toastTimer = 0;
  function notify(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 1900);
  }

  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value);
      notify("Скопировано: " + value);
    } catch {
      const field = document.createElement("textarea");
      field.value = value;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      field.select();
      const copied = document.execCommand("copy");
      field.remove();
      notify(copied ? "Скопировано: " + value : "Не удалось скопировать");
    }
  }

  $("#copyNick").addEventListener("click", () => copyText("@morphynne"));

  const themeToggle = $("#themeToggle");
  const storedTheme = (() => {
    try { return localStorage.getItem("morphynne-theme"); } catch { return null; }
  })();
  if (storedTheme === "light" || storedTheme === "dark") {
    if (storedTheme === "light") root.dataset.theme = "light";
  } else if (window.matchMedia("(prefers-color-scheme: light)").matches) {
    root.dataset.theme = "light";
  }

  themeToggle.addEventListener("click", () => {
    const light = root.dataset.theme !== "light";
    if (light) root.dataset.theme = "light";
    else root.removeAttribute("data-theme");
    try { localStorage.setItem("morphynne-theme", light ? "light" : "dark"); } catch {}
  });

  const menuToggle = $("#menuToggle");
  const mobileNav = $("#mobileNav");
  function closeMenu() {
    mobileNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Открыть меню");
  }
  menuToggle.addEventListener("click", () => {
    const open = menuToggle.getAttribute("aria-expanded") !== "true";
    mobileNav.classList.toggle("open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
  });
  $$("a", mobileNav).forEach(link => link.addEventListener("click", closeMenu));
  document.addEventListener("pointerdown", event => {
    if (!mobileNav.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
  });

  const clock = $("#clock");
  function updateClock() {
    const now = new Date();
    clock.textContent = new Intl.DateTimeFormat("ru-RU", {
      timeZone: "Europe/Kyiv",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).format(now);
  }
  updateClock();
  window.setInterval(updateClock, 30000);

  const progress = $("#progress");
  let scrollQueued = false;
  function updateProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = "scaleX(" + (max > 0 ? window.scrollY / max : 0) + ")";
    scrollQueued = false;
  }
  window.addEventListener("scroll", () => {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(updateProgress);
  }, { passive: true });

  const revealItems = $$(".hero-copy,.hero-visual,.intro-content,.focus-list,.project-card,.project-note,.tool-grid,.player-card,.contact-main,.contact-links");
  if ("IntersectionObserver" in window && !reducedMotion) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
    revealItems.forEach(item => observer.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add("in-view"));
  }

  const audio = $("#audio");
  const playerCard = $(".player-card");
  const playButton = $("#playBtn");
  const timeline = $("#timeline");
  const timelineFill = $("#timelineFill");
  const currentTime = $("#currentTime");
  const duration = $("#duration");
  const muteButton = $("#muteBtn");
  let wasMuted = false;

  const formatTime = seconds => {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const minutes = Math.floor(seconds / 60);
    const remainder = Math.floor(seconds % 60).toString().padStart(2, "0");
    return minutes + ":" + remainder;
  };

  function updateTimeline() {
    const percent = audio.duration > 0 ? (audio.currentTime / audio.duration) * 100 : 0;
    timelineFill.style.width = percent + "%";
    timeline.setAttribute("aria-valuenow", String(Math.round(percent)));
    currentTime.textContent = formatTime(audio.currentTime);
  }

  async function togglePlayback() {
    if (audio.paused) {
      try {
        await audio.play();
      } catch {
        notify("Не удалось запустить аудио");
      }
    } else {
      audio.pause();
    }
  }

  playButton.addEventListener("click", togglePlayback);
  audio.addEventListener("play", () => {
    playerCard.classList.add("playing");
    playButton.setAttribute("aria-label", "Пауза");
  });
  audio.addEventListener("pause", () => {
    playerCard.classList.remove("playing");
    playButton.setAttribute("aria-label", "Воспроизвести");
  });
  audio.addEventListener("ended", updateTimeline);
  audio.addEventListener("loadedmetadata", () => {
    duration.textContent = formatTime(audio.duration);
    timeline.setAttribute("aria-valuemax", "100");
    updateTimeline();
  });
  audio.addEventListener("timeupdate", updateTimeline);
  audio.addEventListener("error", () => notify("Аудиофайл временно недоступен"));

  function seekFromPointer(event) {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const rect = timeline.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * audio.duration;
    updateTimeline();
  }
  timeline.addEventListener("pointerdown", event => {
    timeline.setPointerCapture(event.pointerId);
    seekFromPointer(event);
  });
  timeline.addEventListener("pointermove", event => {
    if (event.buttons === 1) seekFromPointer(event);
  });
  timeline.addEventListener("keydown", event => {
    if (!Number.isFinite(audio.duration)) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      audio.currentTime = Math.max(0, audio.currentTime - 5);
    }
  });

  muteButton.addEventListener("click", () => {
    if (audio.muted) {
      audio.muted = false;
      wasMuted = false;
    } else {
      audio.muted = true;
      wasMuted = true;
    }
    muteButton.textContent = audio.muted ? "SOUND OFF" : "SOUND ON";
    muteButton.setAttribute("aria-label", audio.muted ? "Включить звук" : "Выключить звук");
  });

  document.addEventListener("keydown", event => {
    if (event.code !== "Space") return;
    const target = event.target;
    if (target instanceof HTMLElement && (
      target.isContentEditable ||
      ["INPUT", "TEXTAREA", "BUTTON", "A"].includes(target.tagName) ||
      target.getAttribute("role") === "slider"
    )) return;
    event.preventDefault();
    togglePlayback();
  });

  updateTimeline();
})();