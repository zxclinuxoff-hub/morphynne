(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const card = $(".profile-card");
  const toast = $("#toast");
  const copyButton = $("#copyButton");
  const shareButton = $("#shareButton");
  const playButton = $("#playButton");
  const audio = $("#audio");
  let toastTimer = 0;

  window.addEventListener("load", () => {
    window.requestAnimationFrame(() => card.classList.add("ready"));
  }, { once: true });
  window.setTimeout(() => card.classList.add("ready"), 1600);

  $("#year").textContent = String(new Date().getFullYear());

  function notify(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2200);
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

  copyButton.addEventListener("click", () => copyText("@morphynne"));

  shareButton.addEventListener("click", async () => {
    const data = {
      title: "Morphynne — Developer",
      text: "Morphynne — independent software developer",
      url: window.location.href
    };
    if (navigator.share) {
      try {
        await navigator.share(data);
      } catch (error) {
        if (!(error instanceof Error) || error.name !== "AbortError") {
          notify("Не удалось открыть меню отправки");
        }
      }
    } else {
      await copyText(window.location.href);
    }
  });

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

  audio.addEventListener("play", () => playButton.setAttribute("aria-pressed", "true"));
  audio.addEventListener("pause", () => playButton.setAttribute("aria-pressed", "false"));
  audio.addEventListener("ended", () => playButton.setAttribute("aria-pressed", "false"));
  audio.addEventListener("error", () => notify("Аудиофайл временно недоступен"));
  audio.volume = 0.8;

  document.addEventListener("keydown", event => {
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