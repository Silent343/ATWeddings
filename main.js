import { MESSAGE_WORD_LIMIT, countMessageWords, messageLimitError } from "./contact-message.js";
import { analyticsAvailable, setAnalyticsConsent } from "./google-analytics.js";

const mediaItem = (type, number, aspectRatio) => {
  const id = String(number).padStart(2, "0");
  const filename = type === "image" ? `foto-${id}.webp` : `video-${id}.mp4`;
  return { type, aspectRatio, src: `assets/elite-eventos-iquitos-${filename}` };
};

// Width-to-height ratios from the original files reserve space before media loads.
const laterVideoRatios = [
  0.563, 1.778, 1.793, 0.75, 0.75, 0.563, 0.558, 0.563, 1.793, 0.563, 0.558, 0.563, 0.563, 1.778,
  0.563, 0.563, 0.563, 0.563, 0.563, 0.563, 0.563, 0.563, 0.558, 1.778, 1.778, 0.563, 1.778, 0.563
];

const portfolioMedia = [
  mediaItem("image", 1, 1.475),
  mediaItem("image", 2, 0.75),
  mediaItem("video", 1, 0.75),
  mediaItem("image", 3, 0.667),
  mediaItem("image", 4, 1.492),
  mediaItem("video", 2, 0.563),
  mediaItem("image", 5, 0.739),
  mediaItem("image", 6, 1.499),
  mediaItem("image", 7, 0.8),
  mediaItem("video", 3, 0.563),
  mediaItem("image", 8, 1.461),
  mediaItem("image", 9, 0.75),
  mediaItem("image", 10, 0.656),
  mediaItem("video", 4, 0.563),
  mediaItem("image", 11, 0.461),
  mediaItem("image", 12, 0.667),
  mediaItem("video", 5, 0.563),
  mediaItem("image", 13, 1.481),
  mediaItem("image", 14, 0.73),
  mediaItem("image", 15, 0.333),
  mediaItem("image", 16, 1.4),
  mediaItem("image", 17, 0.334),
  ...laterVideoRatios.map((ratio, index) => mediaItem("video", index + 6, ratio))
];

const header = document.querySelector(".site-header");
const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector(".site-nav");

if (header && menuButton && nav) {
  const navBreakpoint = window.matchMedia("(max-width: 980px)");
  const menuLabel = menuButton.querySelector(".sr-only");
  const isOpen = () => menuButton.getAttribute("aria-expanded") === "true";
  const setMenu = (open) => {
    header.classList.toggle("is-menu-open", open);
    menuButton.classList.toggle("is-open", open);
    nav.classList.toggle("is-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuLabel.textContent = open ? "Cerrar menú" : "Abrir menú";
  };

  header.classList.add("has-menu");
  menuButton.hidden = false;
  menuButton.addEventListener("click", () => setMenu(!isOpen()));
  nav.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link || !navBreakpoint.matches) return;
    setMenu(false);
    document.getElementById(link.hash.slice(1))?.focus({ preventScroll: true });
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen()) {
      setMenu(false);
      menuButton.focus();
    }
  });
  navBreakpoint.addEventListener("change", () => setMenu(false));

  const updateHeader = () => header.classList.toggle("is-scrolled", window.scrollY > 12);
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });
}

const grid = document.querySelector("#media-grid");
const loadMoreButton = document.querySelector("#load-more");
const filters = document.querySelectorAll(".filter-button");
const lightbox = document.querySelector("#lightbox");
const lightboxStage = document.querySelector("#lightbox-stage");
const lightboxType = document.querySelector("#lightbox-type");
const lightboxClose = document.querySelector(".lightbox-close");

let activeFilter = "all";
const galleryPageSize = 12;
let visibleLimit = galleryPageSize;

const filteredMedia = () => activeFilter === "all"
  ? portfolioMedia
  : portfolioMedia.filter((item) => item.type === activeFilter);

const mediaNode = (item, index) => {
  const card = document.createElement("button");
  card.className = "media-card";
  card.type = "button";
  card.dataset.index = String(portfolioMedia.indexOf(item));
  card.style.animationDelay = `${Math.min(index * 20, 160)}ms`;
  card.setAttribute("aria-label", `Abrir ${item.type === "video" ? "video" : "fotografía"} de una celebración en Iquitos, Perú`);

  let media;
  if (item.type === "image") {
    media = document.createElement("img");
    media.src = item.src;
    media.alt = "Celebración en Iquitos, Perú";
    media.loading = "lazy";
    media.decoding = "async";
    media.draggable = false;
  } else {
    media = document.createElement("video");
    media.src = item.src;
    media.muted = true;
    media.playsInline = true;
    media.preload = "metadata";
    media.controlsList = "nodownload noplaybackrate";
    media.disablePictureInPicture = true;
    media.disableRemotePlayback = true;
    media.setAttribute("aria-hidden", "true");
    const badge = document.createElement("span");
    badge.className = "video-badge";
    badge.textContent = "Video";
    card.append(badge);
  }

  const overlay = document.createElement("span");
  overlay.className = "media-card-overlay";
  const watermark = document.createElement("span");
  watermark.className = "media-watermark";
  watermark.setAttribute("aria-hidden", "true");
  watermark.textContent = "ÉLITE · IQUITOS";
  const meta = document.createElement("span");
  meta.className = "media-meta";
  const location = document.createElement("strong");
  location.textContent = "Iquitos, Perú";
  const kind = document.createElement("span");
  kind.textContent = item.type === "video" ? "Historia en movimiento" : "Celebración real";
  const open = document.createElement("span");
  open.className = "media-open";
  open.setAttribute("aria-hidden", "true");
  open.textContent = item.type === "video" ? "▶" : "↗";
  meta.append(location, kind);
  overlay.append(meta, open);
  card.append(media, watermark, overlay);
  return card;
};

const renderGallery = (replace = false) => {
  if (!grid) return;
  const items = filteredMedia();
  const dimensions = getComputedStyle(grid);
  const columnCount = Number.parseInt(dimensions.getPropertyValue("--media-columns"), 10);
  const gap = Number.parseFloat(dimensions.columnGap);
  const minimumHeight = Number.parseFloat(dimensions.getPropertyValue("--media-min-height"));
  const columnWidth = (grid.clientWidth - (columnCount - 1) * gap) / columnCount;
  if (!columnWidth) return;

  const requestedCount = Math.min(visibleLimit, items.length);
  const candidateCount = Math.min(requestedCount + columnCount, items.length);
  const heights = Array(columnCount).fill(0);
  const placements = [];
  let best = { score: Infinity, count: 0, heights };

  // Use the shortest column each time. Try a few more pieces when they help fill out the bottom.
  for (let index = 0; index < candidateCount; index += 1) {
    const column = heights.indexOf(Math.min(...heights));
    const height = Math.ceil(Math.max(minimumHeight, columnWidth / Math.max(.52, items[index].aspectRatio)));
    heights[column] += height + gap;
    placements.push({ column, height });

    const count = index + 1;
    if (count < requestedCount) continue;
    const averageHeight = heights.reduce((total, value) => total + value, 0) / columnCount;
    const spread = (Math.max(...heights) - Math.min(...heights)) / averageHeight;
    const score = spread + .02 * (count - requestedCount);
    if (score < best.score) best = { score, count, heights: heights.slice() };
  }

  const visiblePlacements = placements.slice(0, best.count);
  if (replace) grid.replaceChildren();
  while (grid.childElementCount > best.count) grid.lastElementChild.remove();
  const firstIndex = grid.childElementCount;
  const fragment = document.createDocumentFragment();
  items.slice(firstIndex, best.count).forEach((item, index) => fragment.append(mediaNode(item, index)));
  grid.append(fragment);

  // Level the bottom by sharing the remaining height change across each column's thumbnails.
  const piecesPerColumn = Array(columnCount).fill(0);
  visiblePlacements.forEach(({ column }) => { piecesPerColumn[column] += 1; });
  const activeColumnCount = piecesPerColumn.filter(Boolean).length;
  const targetHeight = Math.round(best.heights.reduce((total, value) => total + value, 0) / (activeColumnCount || 1));
  const offsets = Array.from({ length: columnCount }, () => ({ original: 0, fitted: 0, pieces: 0 }));
  visiblePlacements.forEach(({ column, height }, index) => {
    const offset = offsets[column];
    const totalGaps = piecesPerColumn[column] * gap;
    const scale = (targetHeight - totalGaps) / (best.heights[column] - totalGaps);
    const start = offset.fitted;
    offset.original += height;
    offset.pieces += 1;
    offset.fitted = Math.round(offset.original * scale) + offset.pieces * gap;
    const card = grid.children[index];
    card.style.gridColumnStart = String(column + 1);
    card.style.gridRowStart = String(start + 1);
    card.style.gridRowEnd = "span " + (offset.fitted - start);
  });
  loadMoreButton.hidden = best.count >= items.length;
};

if (grid && "ResizeObserver" in window) {
  let previousWidth = 0;
  const galleryObserver = new ResizeObserver(([entry]) => {
    if (entry.contentRect.width === previousWidth) return;
    previousWidth = entry.contentRect.width;
    renderGallery();
  });
  galleryObserver.observe(grid);
} else {
  window.addEventListener("resize", () => renderGallery(), { passive: true });
}

const updateCounts = () => {
  const imageCount = portfolioMedia.filter((item) => item.type === "image").length;
  const videoCount = portfolioMedia.length - imageCount;
  document.querySelector("#count-all").textContent = String(portfolioMedia.length);
  document.querySelector("#count-images").textContent = String(imageCount);
  document.querySelector("#count-videos").textContent = String(videoCount);
};

filters.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    visibleLimit = galleryPageSize;
    filters.forEach((filter) => {
      const active = filter === button;
      filter.classList.toggle("is-active", active);
      filter.setAttribute("aria-pressed", String(active));
    });
    renderGallery(true);
  });
});

loadMoreButton?.addEventListener("click", () => {
  visibleLimit = grid.childElementCount + galleryPageSize;
  renderGallery();
});

grid?.addEventListener("pointerover", (event) => {
  const video = event.target.closest(".media-card")?.querySelector("video");
  if (video) video.play().catch(() => {});
});

grid?.addEventListener("pointerout", (event) => {
  const card = event.target.closest(".media-card");
  if (card && !card.contains(event.relatedTarget)) {
    const video = card.querySelector("video");
    if (video) { video.pause(); video.currentTime = 0; }
  }
});

const closeLightbox = () => {
  lightboxStage?.querySelector("video")?.pause();
  lightbox?.close();
  document.body.classList.remove("is-locked");
  lightboxStage?.replaceChildren();
};

const openLightbox = (item) => {
  if (!lightbox || !lightboxStage) return;
  const media = document.createElement(item.type === "video" ? "video" : "img");
  media.src = item.src;
  if (item.type === "video") {
    media.controls = true;
    media.autoplay = true;
    media.playsInline = true;
    media.controlsList = "nodownload noplaybackrate";
    media.disablePictureInPicture = true;
    media.disableRemotePlayback = true;
  } else {
    media.alt = "Celebración en Iquitos, Perú";
    media.draggable = false;
  }
  const mediaWrap = document.createElement("div");
  mediaWrap.className = "lightbox-media-wrap";
  const watermark = document.createElement("span");
  watermark.className = "media-watermark media-watermark--lightbox";
  watermark.setAttribute("aria-hidden", "true");
  watermark.textContent = "ÉLITE · EVENT'S IQUITOS";
  mediaWrap.append(media, watermark);
  lightboxType.textContent = item.type === "video" ? "Video" : "Fotografía";
  lightboxStage.replaceChildren(mediaWrap);
  lightbox.showModal();
  document.body.classList.add("is-locked");
};

grid?.addEventListener("click", (event) => {
  const card = event.target.closest(".media-card");
  if (!card) return;
  openLightbox(portfolioMedia[Number(card.dataset.index)]);
});

lightboxClose?.addEventListener("click", closeLightbox);
lightbox?.addEventListener("click", (event) => { if (event.target === lightbox) closeLightbox(); });
lightbox?.addEventListener("cancel", (event) => { event.preventDefault(); closeLightbox(); });

const protectedMediaSelector = ".media-card, .lightbox-stage, .hero-image-wrap, .story-media-frame";
document.addEventListener("contextmenu", (event) => {
  if (event.target.closest(protectedMediaSelector)) event.preventDefault();
});
document.addEventListener("dragstart", (event) => {
  if (event.target.closest(protectedMediaSelector)) event.preventDefault();
});

const tiltFrame = document.querySelector("[data-tilt]");
if (tiltFrame) {
  const tiltMode = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const resetTilt = () => {
    tiltFrame.classList.remove("is-tilting");
    tiltFrame.style.removeProperty("--tilt-x");
    tiltFrame.style.removeProperty("--tilt-y");
  };
  tiltFrame.addEventListener("pointermove", (event) => {
    if (!tiltMode.matches || event.pointerType === "touch") return;
    const frame = tiltFrame.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (event.clientX - frame.left) / frame.width));
    const y = Math.min(1, Math.max(0, (event.clientY - frame.top) / frame.height));
    tiltFrame.style.setProperty("--tilt-x", (5 - 10 * y) + "deg");
    tiltFrame.style.setProperty("--tilt-y", (14 * x - 7) + "deg");
    tiltFrame.classList.add("is-tilting");
  });
  tiltFrame.addEventListener("pointerleave", resetTilt);
  tiltFrame.addEventListener("pointercancel", resetTilt);
  tiltMode.addEventListener("change", resetTilt);
}

if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      target.classList.remove("is-pending");
      observer.unobserve(target);
    });
  }, { rootMargin: "0px 0px 48px" });

  document.querySelectorAll(".reveal").forEach((element) => {
    if (element.getBoundingClientRect().top < window.innerHeight) return;
    element.classList.add("is-pending");
    revealObserver.observe(element);
  });

  const sceneObserver = new IntersectionObserver((entries, observer) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.remove("is-scene-pending");
      target.classList.add("is-scene-playing");
      observer.unobserve(target);
    }
  }, { threshold: .14, rootMargin: "0px 0px -24px" });

  for (const title of document.querySelectorAll("[data-word-reveal]")) {
    const text = title.textContent.trim();
    const visual = document.createElement("span");
    visual.setAttribute("aria-hidden", "true");
    text.split(/\s+/).forEach((word, index) => {
      if (index > 0) visual.append(" ");
      const piece = document.createElement("span");
      piece.className = "reveal-word";
      piece.style.setProperty("--word-delay", (index * 86) + "ms");
      piece.textContent = word;
      visual.append(piece);
    });
    title.setAttribute("aria-label", text);
    title.replaceChildren(visual);
  }
  document.querySelectorAll("[data-word-reveal], [data-service-deck], [data-service-card]").forEach((element) => {
    element.classList.add("is-scene-pending");
    sceneObserver.observe(element);
  });
}

const dateInput = document.querySelector('input[type="date"]');
if (dateInput) dateInput.min = new Date().toISOString().split("T")[0];

const contactForm = document.querySelector(".contact-form");
const formStartedAt = { value: Date.now() };
let csrfToken = "";

const validationMessages = {
  name: (value) => /^[\p{L}\p{M}][\p{L}\p{M}'’ .-]{1,79}$/u.test(value.trim()) ? "" : "Escribe un nombre válido de 2 a 80 caracteres.",
  phone: (value) => /^\+?[0-9()\s-]{7,20}$/.test(value.trim()) ? "" : "Escribe un número de celular válido.",
  email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u.test(value.trim()) && value.length <= 120 ? "" : "Escribe un correo válido, por ejemplo nombre@dominio.com.",
  date: (value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value) ? "" : "Selecciona una fecha válida.",
  message: (value) => messageLimitError(countMessageWords(value)),
  consent: (value) => value ? "" : "Necesitamos tu autorización para responder la consulta."
};

const fieldElement = (name) => contactForm?.elements.namedItem(name);
const setFieldError = (name, message = "") => {
  const field = fieldElement(name);
  const error = document.querySelector(`#${name}-error`);
  if (!field || !error) return;
  error.textContent = message;
  field.setAttribute("aria-invalid", String(Boolean(message)));
  field.closest(".form-field, .consent-field")?.classList.toggle("has-error", Boolean(message));
};

const validateField = (name) => {
  const field = fieldElement(name);
  if (!field || !validationMessages[name]) return "";
  const value = field.type === "checkbox" ? field.checked : field.value;
  const message = validationMessages[name](value);
  setFieldError(name, message);
  return message;
};

const validateForm = () => {
  const names = Object.keys(validationMessages);
  const invalid = names.filter((name) => validateField(name));
  if (invalid.length) fieldElement(invalid[0])?.focus();
  return invalid.length === 0;
};

Object.keys(validationMessages).forEach((name) => {
  const field = fieldElement(name);
  field?.addEventListener("blur", () => validateField(name));
  if (name === "message") return;
  field?.addEventListener(field.type === "checkbox" ? "change" : "input", () => {
    if (field.getAttribute("aria-invalid") === "true") validateField(name);
  });
});

const messageField = fieldElement("message");
const wordCount = document.querySelector("#message-word-count");
let lastServiceMessage = "";
const updateWordCount = () => {
  if (!messageField || !wordCount) return;
  const words = countMessageWords(messageField.value);
  const error = messageLimitError(words);
  wordCount.textContent = words + " / " + MESSAGE_WORD_LIMIT + " palabras";
  wordCount.classList.toggle("is-over-limit", Boolean(error));
  if (error || messageField.getAttribute("aria-invalid") === "true") setFieldError("message", error);
};
messageField?.addEventListener("input", updateWordCount);
contactForm?.addEventListener("reset", () => {
  lastServiceMessage = "";
  queueMicrotask(updateWordCount);
});
updateWordCount();

document.querySelectorAll("[data-service]").forEach((link) => {
  link.addEventListener("click", (event) => {
    if (!messageField || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const service = link.dataset.service.toLocaleLowerCase("es-PE");
    const message = "Hola, equipo de ÉLITE. Me interesa el servicio de " + service + " para mi celebración. ¿Podrían orientarme sobre la disponibilidad y cómo solicitar una cotización? Gracias.";
    let draft = messageField.value;
    if (lastServiceMessage && (draft === lastServiceMessage || draft.startsWith(lastServiceMessage + "\n\n"))) {
      draft = draft.slice(lastServiceMessage.length).trimStart();
    }
    messageField.value = draft.trim() ? message + "\n\n" + draft : message;
    lastServiceMessage = message;
    messageField.dispatchEvent(new Event("input", { bubbles: true }));
  });
});

const refreshCsrfToken = async () => {
  const response = await fetch("/api/csrf", { headers: { Accept: "application/json" }, credentials: "same-origin" });
  if (!response.ok) throw new Error("CSRF_UNAVAILABLE");
  csrfToken = (await response.json()).token;
};

const showFormStatus = (message, type = "") => {
  const status = contactForm?.querySelector(".form-status");
  if (!status) return;
  status.textContent = message;
  status.className = `form-status${type ? ` is-${type}` : ""}`;
};

const submitContact = async (payload, retry = true) => {
  if (!csrfToken) await refreshCsrfToken();
  const response = await fetch("/api/contact", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", Accept: "application/json", "X-CSRF-Token": csrfToken },
    body: JSON.stringify(payload)
  });
  const result = await response.json().catch(() => ({ ok: false, message: "Respuesta inesperada del servidor." }));
  if (response.status === 403 && result.code === "CSRF" && retry) {
    await refreshCsrfToken();
    return submitContact(payload, false);
  }
  return { response, result };
};

contactForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  showFormStatus("");
  if (!validateForm()) {
    showFormStatus("Revisa los campos marcados antes de enviar.", "error");
    return;
  }

  const submitButton = contactForm.querySelector(".form-submit");
  const submitLabel = contactForm.querySelector(".submit-label");
  submitButton.disabled = true;
  submitButton.setAttribute("aria-busy", "true");
  submitLabel.textContent = "Enviando…";

  const payload = {
    name: fieldElement("name").value,
    phone: fieldElement("phone").value,
    email: fieldElement("email").value,
    date: fieldElement("date").value,
    message: fieldElement("message").value,
    consent: fieldElement("consent").checked,
    website: fieldElement("website").value,
    startedAt: formStartedAt.value
  };

  try {
    const { response, result } = await submitContact(payload);
    const fields = result.fields ?? result.errors;
    if (fields) Object.entries(fields).forEach(([name, message]) => setFieldError(name, message));
    if (!response.ok) {
      showFormStatus(result.message || "No pudimos enviar tu consulta.", "error");
      const firstInvalid = contactForm.querySelector('[aria-invalid="true"]');
      firstInvalid?.focus();
      return;
    }
    contactForm.reset();
    Object.keys(validationMessages).forEach((name) => setFieldError(name));
    formStartedAt.value = Date.now();
    showFormStatus(result.message, "success");
    await refreshCsrfToken();
  } catch {
    showFormStatus("No pudimos conectar con el servidor. Revisa tu conexión e inténtalo nuevamente.", "error");
  } finally {
    submitButton.disabled = false;
    submitButton.removeAttribute("aria-busy");
    submitLabel.textContent = "Enviar consulta";
  }
});

refreshCsrfToken().catch(() => showFormStatus("El formulario no está disponible temporalmente.", "error"));

const cookieBanner = document.querySelector("#cookie-banner");
const cookieSettings = document.querySelector("[data-cookie-settings]");
const analyticsButton = cookieBanner?.querySelector('[data-cookie-choice="analytics"]');
const analyticsDescription = document.querySelector("#analytics-description");
const consentKey = analyticsAvailable ? "elite_cookie_consent_v2" : "elite_cookie_consent_v1";
let savedCookieChoice = null;
try { savedCookieChoice = localStorage.getItem(consentKey); } catch {}
if (cookieBanner) {
  const allowed = analyticsAvailable && savedCookieChoice === "analytics";
  const hasChoice = allowed || savedCookieChoice === "essential" || (!analyticsAvailable && savedCookieChoice === "all");
  cookieBanner.hidden = hasChoice;
  if (analyticsButton) analyticsButton.hidden = !analyticsAvailable;
  if (analyticsDescription) analyticsDescription.hidden = !analyticsAvailable;
  setAnalyticsConsent(allowed);

  let settingsOpened = false;
  if (cookieSettings) cookieSettings.hidden = false;
  cookieSettings?.addEventListener("click", () => {
    settingsOpened = true;
    cookieBanner.hidden = false;
    cookieBanner.scrollIntoView({ block: "start" });
    cookieBanner.focus({ preventScroll: true });
  });

  cookieBanner.querySelectorAll("[data-cookie-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      const choice = button.dataset.cookieChoice;
      if (choice === "analytics" && !analyticsAvailable) return;
      try { localStorage.setItem(consentKey, choice); } catch {}
      setAnalyticsConsent(choice === "analytics");
      cookieBanner.hidden = true;
      if (settingsOpened) cookieSettings?.focus();
      settingsOpened = false;
    });
  });
}

document.querySelector("#current-year").textContent = String(new Date().getFullYear());
updateCounts();
renderGallery();
