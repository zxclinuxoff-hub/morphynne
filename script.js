(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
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
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const field = document.createElement("textarea");
        field.value = value;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.left = "-9999px";
        document.body.append(field);
        field.select();
        const copied = document.execCommand("copy");
        field.remove();
        if (!copied) throw new Error("Clipboard unavailable");
      }
      notify("Скопировано: " + value);
    } catch {
      notify("Не удалось скопировать");
    }
  }

  $("#copyNick").addEventListener("click", () => copyText("@morphynne"));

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
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMenu();
  });

  const clock = $("#clock");
  function updateClock() {
    clock.textContent = new Intl.DateTimeFormat("ru-RU", {
      timeZone: "Europe/Kyiv",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).format(new Date());
  }
  updateClock();
  window.setInterval(updateClock, 30000);

  const progress = $("#progress");
  let scrollQueued = false;
  function updateProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = "scaleX(" + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ")";
    scrollQueued = false;
  }
  window.addEventListener("scroll", () => {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(updateProgress);
  }, { passive: true });
  window.addEventListener("resize", updateProgress, { passive: true });

  const revealItems = $$(".hero-copy,.hero-visual,.intro-content,.focus-list,.project-card,.project-note,.tool-grid,.player-card,.contact-main,.contact-links");
  if ("IntersectionObserver" in window && !reducedMotion) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });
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

  const formatTime = seconds => {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const minutes = Math.floor(seconds / 60);
    return minutes + ":" + Math.floor(seconds % 60).toString().padStart(2, "0");
  };

  function updateTimeline() {
    const validDuration = Number.isFinite(audio.duration) && audio.duration > 0;
    const percent = validDuration ? Math.min(100, (audio.currentTime / audio.duration) * 100) : 0;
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
    updateTimeline();
  });
  audio.addEventListener("durationchange", () => {
    duration.textContent = formatTime(audio.duration);
  });
  audio.addEventListener("timeupdate", updateTimeline);
  audio.addEventListener("error", () => notify("Аудиофайл временно недоступен"));

  function seekFromPointer(event) {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const rect = timeline.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * audio.duration;
    updateTimeline();
  }
  timeline.addEventListener("pointerdown", event => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    timeline.setPointerCapture(event.pointerId);
    seekFromPointer(event);
  });
  timeline.addEventListener("pointermove", event => {
    if (event.buttons === 1 || event.pressure > 0) seekFromPointer(event);
  });
  timeline.addEventListener("keydown", event => {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      audio.currentTime = Math.max(0, audio.currentTime - 5);
    } else if (event.key === "Home") {
      event.preventDefault();
      audio.currentTime = 0;
    } else if (event.key === "End") {
      event.preventDefault();
      audio.currentTime = audio.duration;
    }
    updateTimeline();
  });

  muteButton.addEventListener("click", () => {
    audio.muted = !audio.muted;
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
  updateProgress();
})();