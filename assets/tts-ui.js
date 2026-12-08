(function () {
  const track = document.querySelector(".gallery-track");
  const count = document.querySelector(".gallery-count");

  function slideIndex() {
    if (!track) return 0;
    const width = track.clientWidth || 1;
    return Math.max(0, Math.min(track.children.length - 1, Math.round(track.scrollLeft / width)));
  }

  function paintCount() {
    if (!track || !count) return;
    const index = slideIndex();
    count.textContent = `${index + 1}/${track.children.length}`;
    count.setAttribute("aria-label", `Imagem ${index + 1} de ${track.children.length}`);
  }

  function go(delta) {
    if (!track) return;
    const next = Math.max(0, Math.min(track.children.length - 1, slideIndex() + delta));
    track.scrollTo({ left: next * track.clientWidth, behavior: "smooth" });
  }

  track?.addEventListener("scroll", paintCount, { passive: true });
  document.querySelector(".gallery-arrow-prev")?.addEventListener("click", () => go(-1));
  document.querySelector(".gallery-arrow-next")?.addEventListener("click", () => go(1));
  paintCount();

  const FLASH_MS = 9 * 60 * 1000;
  function flashLeftSeconds() {
    const now = Date.now();
    let until = 0;
    try { until = Number(sessionStorage.getItem("omo_flash_until") || 0); } catch (_) {}
    if (!until || until <= now) {
      until = now + FLASH_MS;
      try { sessionStorage.setItem("omo_flash_until", String(until)); } catch (_) {}
    }
    return Math.max(1, Math.ceil((until - now) / 1000));
  }
  function paintTimer() {
    const left = flashLeftSeconds();
    const mm = String(Math.floor(left / 60)).padStart(2, "0");
    const ss = String(left % 60).padStart(2, "0");
    const text = `00:${mm}:${ss}`;
    document.querySelectorAll(".flash-timer").forEach((timer) => {
      timer.textContent = text;
    });
  }
  paintTimer();
  window.setInterval(paintTimer, 1000);

  const menu = document.getElementById("account-menu");
  document.querySelector("[data-account]")?.addEventListener("click", () => {
    if (!menu) return;
    menu.hidden = !menu.hidden;
  });
  document.addEventListener("click", (ev) => {
    if (!menu || menu.hidden) return;
    if (!ev.target.closest(".header-account")) menu.hidden = true;
  });

  document.querySelector("[data-back]")?.addEventListener("click", () => {
    const exit = document.getElementById("exit-coupon");
    const seen = sessionStorage.getItem("omo_exit") === "1";
    if (exit && !seen) {
      sessionStorage.setItem("omo_exit", "1");
      exit.hidden = false;
      return;
    }
    if (history.length > 1) history.back();
  });

  document.querySelectorAll("[data-close-sheet]").forEach((btn) => {
    btn.addEventListener("click", () => {
      btn.closest(".sheet, dialog, [data-sheet]")?.setAttribute("hidden", "");
      const host = btn.closest("[id]");
      if (host) host.hidden = true;
    });
  });

  document.querySelectorAll("[data-open-sheet]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sheet = document.getElementById(btn.dataset.openSheet);
      if (sheet) sheet.hidden = false;
    });
  });

  document.querySelectorAll(".sheet").forEach((sheet) => {
    sheet.addEventListener("click", (ev) => {
      if (ev.target === sheet) sheet.hidden = true;
    });
  });

  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  document.querySelectorAll("[data-photo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!lightbox || !lightboxImg) return;
      lightboxImg.src = btn.dataset.photo;
      lightboxImg.alt = btn.dataset.alt || "Foto da avaliação";
      lightbox.hidden = false;
    });
  });
  lightbox?.addEventListener("click", (ev) => {
    if (ev.target === lightbox || ev.target.closest("[data-close-sheet]")) lightbox.hidden = true;
  });

  document.querySelector("[data-save]")?.addEventListener("click", (ev) => {
    const btn = ev.currentTarget;
    const on = btn.getAttribute("aria-pressed") !== "true";
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });

  document.querySelector(".search-form")?.addEventListener("submit", (ev) => ev.preventDefault());

  document.querySelectorAll(".review-meta button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const on = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  });

  const reviewList = document.querySelector("#avaliacoes .review-list");
  const reviewPager = document.querySelector("#avaliacoes .pagination");
  const reviewPrev = reviewPager?.querySelector("button");
  const reviewNext = reviewPager?.querySelector("button:last-of-type");
  const reviewLabel = reviewPager?.querySelector("span");
  const perPage = 3;
  let reviewPage = 1;

  function paintReviews(scroll) {
    const star = document.querySelector('#avaliacoes [data-star][aria-pressed="true"]')?.dataset.star || "all";
    const all = [...document.querySelectorAll("#avaliacoes .review-card")];
    const shown = all.filter((card) => star === "all" || card.dataset.review === star);
    const pages = Math.max(1, Math.ceil(shown.length / perPage));
    reviewPage = Math.min(Math.max(1, reviewPage), pages);
    const start = (reviewPage - 1) * perPage;
    const visible = new Set(shown.slice(start, start + perPage));
    all.forEach((card) => {
      card.hidden = !visible.has(card);
    });
    if (reviewPrev) reviewPrev.disabled = reviewPage <= 1;
    if (reviewNext) reviewNext.disabled = reviewPage >= pages || shown.length === 0;
    if (reviewLabel) reviewLabel.textContent = `Página ${reviewPage} de ${pages}`;
    if (scroll) {
      const first = shown[start];
      const bar = document.querySelector(".site-header");
      const offset = (bar?.getBoundingClientRect().height || 56) + 10;
      const top = (first?.getBoundingClientRect().top || 0) + window.scrollY - offset;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  }

  reviewPrev?.addEventListener("click", () => {
    reviewPage -= 1;
    paintReviews(true);
  });
  reviewNext?.addEventListener("click", () => {
    reviewPage += 1;
    paintReviews(true);
  });

  document.querySelectorAll("#avaliacoes [data-star]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#avaliacoes [data-star]").forEach((item) => {
        item.setAttribute("aria-pressed", item === btn ? "true" : "false");
      });
      reviewPage = 1;
      paintReviews(false);
    });
  });

  paintReviews(false);
})();
