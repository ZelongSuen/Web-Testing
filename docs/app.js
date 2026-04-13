const DEFAULT_INTERVAL_MS = 3000;

const els = {
  card: document.getElementById("card"),
  mediaSlide: document.getElementById("mediaSlide"),
  mediaImg: document.getElementById("mediaImg"),
  timePill: document.getElementById("timePill"),
  title: document.getElementById("title"),
  desc: document.getElementById("desc"),
  count: document.getElementById("count"),
  empty: document.getElementById("emptyState"),
  btnPause: document.getElementById("btnPause"),
  templateBtns: Array.from(document.querySelectorAll("[data-template]")),
};

let slides = [];
let idx = 0;
let template = 1;
let timer = null;
let paused = false;

function clampIndex(n, len) {
  if (!len) return 0;
  return ((n % len) + len) % len;
}

function safeText(v, fallback = "—") {
  const s = String(v ?? "").trim();
  return s.length ? s : fallback;
}

function setTemplate(next) {
  template = next === 2 ? 2 : 1;
  els.templateBtns.forEach((b) => b.classList.toggle("is-active", Number(b.dataset.template) === template));
  els.card.classList.toggle("tpl1", template === 1);
  els.card.classList.toggle("tpl2", template === 2);
  render();
}

function restartTimer() {
  if (timer) window.clearInterval(timer);
  timer = window.setInterval(() => {
    if (paused) return;
    next();
  }, DEFAULT_INTERVAL_MS);
}

function render() {
  if (!slides.length) {
    els.card.hidden = true;
    els.empty.hidden = false;
    return;
  }
  els.card.hidden = false;
  els.empty.hidden = true;

  const s = slides[idx];

  // reset animation by swapping class & forcing reflow
  els.card.classList.remove("tpl1", "tpl2");
  // eslint-disable-next-line no-unused-expressions
  els.card.offsetHeight;
  els.card.classList.add(template === 1 ? "tpl1" : "tpl2");

  // reset animated text elements
  for (const el of [els.timePill, els.title, els.desc]) {
    el.style.animation = "none";
    // eslint-disable-next-line no-unused-expressions
    el.offsetHeight;
    el.style.animation = "";
  }

  const url = s?.src ? encodeURI(s.src) : "";
  els.mediaImg.style.backgroundImage = url ? `url("${url}")` : "none";
  els.mediaImg.style.opacity = "0";
  els.mediaSlide.style.animation = "none";
  // eslint-disable-next-line no-unused-expressions
  els.mediaImg.offsetHeight;
  els.mediaImg.style.opacity = "";
  // eslint-disable-next-line no-unused-expressions
  els.mediaSlide.offsetHeight;
  els.mediaSlide.style.animation = "";

  if (url) {
    applyOrientationMotion(url);
  }

  els.timePill.textContent = safeText(s?.time);
  els.title.textContent = safeText(s?.title);
  els.desc.textContent = safeText(s?.desc);

  els.count.textContent = `${idx + 1} / ${slides.length}`;
}

let lastProbeUrl = "";
async function applyOrientationMotion(url) {
  // avoid racing when quickly switching
  lastProbeUrl = url;
  const img = new Image();
  img.decoding = "async";
  img.loading = "eager";
  img.src = url;
  try {
    if (img.decode) await img.decode();
  } catch {
    // ignore; we can still read natural sizes on load
  }

  // If decode didn't finish, wait for load/error once.
  if (!img.naturalWidth) {
    await new Promise((resolve) => {
      img.onload = () => resolve();
      img.onerror = () => resolve();
    });
  }

  if (lastProbeUrl !== url) return;

  const w = img.naturalWidth || 1;
  const h = img.naturalHeight || 1;
  const landscape = w >= h;

  // Movement rules per your request:
  // - landscape: left/right pan
  // - portrait: up/down pan
  if (landscape) {
    els.mediaImg.style.setProperty("--kb-scale-from", template === 2 ? "1.10" : "1.12");
    els.mediaImg.style.setProperty("--kb-scale-to", template === 2 ? "1.20" : "1.22");
    els.mediaImg.style.setProperty("--kb-x-from", template === 2 ? "16px" : "10px");
    els.mediaImg.style.setProperty("--kb-x-to", template === 2 ? "-16px" : "-18px");
    els.mediaImg.style.setProperty("--kb-y-from", "0px");
    els.mediaImg.style.setProperty("--kb-y-to", "0px");
  } else {
    els.mediaImg.style.setProperty("--kb-scale-from", template === 2 ? "1.10" : "1.12");
    els.mediaImg.style.setProperty("--kb-scale-to", template === 2 ? "1.20" : "1.22");
    els.mediaImg.style.setProperty("--kb-x-from", "0px");
    els.mediaImg.style.setProperty("--kb-x-to", "0px");
    els.mediaImg.style.setProperty("--kb-y-from", template === 2 ? "12px" : "10px");
    els.mediaImg.style.setProperty("--kb-y-to", template === 2 ? "-12px" : "-18px");
  }
}

function next() {
  idx = clampIndex(idx + 1, slides.length);
  render();
}

function prev() {
  idx = clampIndex(idx - 1, slides.length);
  render();
}

function togglePause() {
  paused = !paused;
  els.btnPause.classList.toggle("is-paused", paused);
  els.btnPause.setAttribute("aria-pressed", paused ? "true" : "false");
  els.btnPause.textContent = paused ? "播放" : "暂停";
}

async function loadSlides() {
  // Prefer user generated list.
  const res = await fetch("./data/slides.json", { cache: "no-store" }).catch(() => null);
  if (!res || !res.ok) return [];
  const data = await res.json().catch(() => null);
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.slides)) return data.slides;
  return [];
}

function bindUI() {
  els.templateBtns.forEach((b) => {
    b.addEventListener("click", () => setTemplate(Number(b.dataset.template)));
  });

  els.btnPause.addEventListener("click", togglePause);

  window.addEventListener("keydown", (e) => {
    if (e.key === " " || e.key === "Spacebar") {
      e.preventDefault();
      togglePause();
      return;
    }
    if (e.key === "ArrowRight") next();
    if (e.key === "ArrowLeft") prev();
    if (e.key === "1") setTemplate(1);
    if (e.key === "2") setTemplate(2);
  });

  // swipe on mobile
  let startX = 0;
  let startY = 0;
  let active = false;
  els.card.addEventListener(
    "touchstart",
    (e) => {
      const t = e.touches?.[0];
      if (!t) return;
      active = true;
      startX = t.clientX;
      startY = t.clientY;
    },
    { passive: true }
  );
  els.card.addEventListener(
    "touchend",
    (e) => {
      if (!active) return;
      active = false;
      const t = e.changedTouches?.[0];
      if (!t) return;
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      if (dx < 0) next();
      else prev();
    },
    { passive: true }
  );
}

async function main() {
  bindUI();
  slides = await loadSlides();
  idx = 0;
  setTemplate(1);
  render();
  restartTimer();
}

main();
