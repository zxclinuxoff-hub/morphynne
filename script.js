(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const loader = $("#loader");
  const loaderFill = $("#loaderFill");
  const loaderPercent = $("#loaderPercent");
  const loaderStatus = $("#loaderStatus");
  const loaderLog = $("#loaderLog");
  const bootMessages = [
    "› loading interface components",
    "› mounting project modules",
    "› synchronizing visual systems",
    "› environment ready"
  ];
  let bootStep = 0;
  function finishLoading() {
    if (!loader || loader.classList.contains("done")) return;
    loaderFill.style.width = "100%";
    loaderPercent.textContent = "100%";
    loaderStatus.textContent = "SYSTEM READY";
    loader.classList.add("done");
    window.setTimeout(() => loader.remove(), 800);
  }
  if (loader) {
    const bootTimer = window.setInterval(() => {
      bootStep += 1;
      const percent = Math.min(100, bootStep * 25);
      loaderFill.style.width = percent + "%";
      loaderPercent.textContent = String(percent).padStart(2, "0") + "%";
      if (bootStep <= bootMessages.length) {
        const line = document.createElement("span");
        line.textContent = bootMessages[bootStep - 1];
        loaderLog.replaceChildren(line);
      }
      if (bootStep >= 4) {
        window.clearInterval(bootTimer);
        window.setTimeout(finishLoading, reducedMotion ? 0 : 220);
      }
    }, reducedMotion ? 1 : 190);
    window.addEventListener("load", () => window.setTimeout(finishLoading, reducedMotion ? 0 : 650), { once: true });
    window.setTimeout(finishLoading, 2600);
  }

  $("#year").textContent = String(new Date().getFullYear());

  const toast = $("#toast");
  let toastTimer = 0;
  function notify(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2100);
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
        field.style.opacity = "0";
        field.style.pointerEvents = "none";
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
  $("#shareBtn").addEventListener("click", async () => {
    const data = { title: "Morphynne — Software Developer", text: "Мой сайт и проекты", url: window.location.href };
    if (navigator.share) {
      try {
        await navigator.share(data);
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") notify("Не удалось открыть меню отправки");
      }
    } else {
      await copyText(window.location.href);
    }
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
    clock.textContent = new Intl.DateTimeFormat("ru-RU", {
      timeZone: "Europe/Kyiv", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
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

  const revealItems = $$(".reveal,.focus-list,.project-card,.project-note,.tool-grid,.terminal-window,.player-card,.contact-main,.contact-links");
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

  const avatarButton = $("#avatarBtn");
  const burstCount = $("#burstCount");
  let avatarClicks = 0;
  let burstTimer = 0;
  avatarButton.addEventListener("click", () => {
    avatarClicks += 1;
    burstCount.textContent = String(avatarClicks);
    burstCount.classList.add("show");
    window.clearTimeout(burstTimer);
    burstTimer = window.setTimeout(() => burstCount.classList.remove("show"), 1000);
    if (avatarClicks >= 7) {
      avatarClicks = 0;
      burstCount.classList.remove("show");
      showHello();
    }
  });

  const hello = $("#hello");
  const helloText = $("#helloText");
  let helloTimer = 0;
  function showHello() {
    window.clearInterval(helloTimer);
    hello.hidden = false;
    helloText.textContent = "";
    const message = "hello from morphynne";
    if (reducedMotion) {
      helloText.textContent = message;
      return;
    }
    let index = 0;
    helloTimer = window.setInterval(() => {
      helloText.textContent += message[index] || "";
      index += 1;
      if (index >= message.length) window.clearInterval(helloTimer);
    }, 42);
  }
  function closeHello() {
    window.clearInterval(helloTimer);
    hello.hidden = true;
  }
  $("#helloClose").addEventListener("click", closeHello);
  hello.addEventListener("click", event => {
    if (event.target === hello) closeHello();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeMenu();
      if (!hello.hidden) closeHello();
    }
  });

  const ghostToggle = $("#ghostToggle");
  const ghostBody = $("#ghostBody");
  ghostToggle.addEventListener("click", () => {
    const open = ghostToggle.getAttribute("aria-expanded") !== "true";
    ghostToggle.setAttribute("aria-expanded", String(open));
    ghostBody.hidden = !open;
    ghostToggle.querySelector("span").textContent = open ? "−" : "+";
    ghostToggle.firstChild.textContent = open ? "Свернуть " : "Подробнее ";
  });

  const termOut = $("#termOut");
  const termForm = $("#termForm");
  const termInput = $("#termInput");
  function printTerminal(text, type = "result") {
    const line = document.createElement("div");
    line.className = "terminal-line " + type;
    line.textContent = text;
    termOut.append(line);
    termOut.scrollTop = termOut.scrollHeight;
  }
  const commands = {
    help: () => [
      "Доступно: help, whoami, stack, ghostsee --status, date, hello, clear",
      "Подсказка: нажми на аватар 7 раз для секретного сообщения."
    ],
    whoami: () => ["Morphynne — independent developer.", "Создаю backend-сервисы, Telegram-продукты и web-интерфейсы."],
    stack: () => ["Python · C++ · JavaScript · TypeScript · Java", "FastAPI · aiogram · PostgreSQL · Supabase · Linux · Docker"],
    "ghostsee --status": () => ["GhostSee: ACTIVE — Telegram product in continuous development."],
    date: () => [new Date().toLocaleString("ru-RU")],
    hello: () => {
      showHello();
      return ["hello from morphynne"];
    },
    clear: () => {
      termOut.replaceChildren();
      return [];
    }
  };
  function runCommand(raw) {
    const command = raw.trim().toLowerCase();
    if (!command) return;
    printTerminal("$ " + raw, "command");
    const action = commands[command];
    if (!action) {
      printTerminal("Команда не найдена: " + command + ". Напиши help.", "error");
      return;
    }
    action().forEach((line, index) => {
      window.setTimeout(() => printTerminal(line), reducedMotion ? 0 : index * 55);
    });
  }
  termForm.addEventListener("submit", event => {
    event.preventDefault();
    runCommand(termInput.value);
    termInput.value = "";
  });
  $$("[data-cmd]").forEach(button => button.addEventListener("click", () => runCommand(button.dataset.cmd)));
  printTerminal("morphynne terminal v6.0 — напиши help", "result");

  const audio = $("#audio");
  const playerCard = $(".player-card");
  const playButton = $("#playBtn");
  const timeline = $("#timeline");
  const timelineFill = $("#timelineFill");
  const currentTime = $("#currentTime");
  const duration = $("#duration");
  const muteButton = $("#muteBtn");
  const volume = $("#volume");
  const loopButton = $("#loopBtn");
  const formatTime = seconds => {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    return Math.floor(seconds / 60) + ":" + Math.floor(seconds % 60).toString().padStart(2, "0");
  };
  function updateTimeline() {
    const valid = Number.isFinite(audio.duration) && audio.duration > 0;
    const percent = valid ? Math.min(100, audio.currentTime / audio.duration * 100) : 0;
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
  audio.addEventListener("loadedmetadata", () => {
    duration.textContent = formatTime(audio.duration);
    updateTimeline();
  });
  audio.addEventListener("durationchange", () => {
    duration.textContent = formatTime(audio.duration);
  });
  audio.addEventListener("timeupdate", updateTimeline);
  audio.addEventListener("ended", updateTimeline);
  audio.addEventListener("error", () => notify("Аудиофайл временно недоступен"));
  function seekFromPointer(event) {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const rect = timeline.getBoundingClientRect();
    if (rect.width <= 0) return;
    audio.currentTime = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)) * audio.duration;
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
    if (event.key === "ArrowRight") audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
    else if (event.key === "ArrowLeft") audio.currentTime = Math.max(0, audio.currentTime - 5);
    else if (event.key === "Home") audio.currentTime = 0;
    else if (event.key === "End") audio.currentTime = audio.duration;
    else return;
    event.preventDefault();
    updateTimeline();
  });
  $("#rewBtn").addEventListener("click", () => {
    audio.currentTime = Math.max(0, audio.currentTime - 10);
    updateTimeline();
  });
  $("#fwdBtn").addEventListener("click", () => {
    if (Number.isFinite(audio.duration)) audio.currentTime = Math.min(audio.duration, audio.currentTime + 10);
    updateTimeline();
  });
  loopButton.addEventListener("click", () => {
    audio.loop = !audio.loop;
    loopButton.setAttribute("aria-pressed", String(audio.loop));
    loopButton.textContent = audio.loop ? "LOOP ON" : "LOOP OFF";
  });
  volume.addEventListener("input", () => {
    audio.volume = Number(volume.value);
    audio.muted = audio.volume === 0;
    muteButton.textContent = audio.muted ? "SOUND OFF" : "SOUND ON";
  });
  muteButton.addEventListener("click", () => {
    audio.muted = !audio.muted;
    muteButton.textContent = audio.muted ? "SOUND OFF" : "SOUND ON";
  });
  audio.volume = Number(volume.value);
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